import type { CallOutcome, ICallPushData, ICallRef } from "@yacs/dto/call";
import { CallEvent, MessageEvent } from "@yacs/dto/events";
import { Types } from "mongoose";
import { io } from "../server";
import { Conversation } from "../conversation/conversation-model";
import { Message, MessageStatus, type IMessage, type IMessageDoc } from "../message/message-model";
import { User } from "../user/user-model";
import { isPresent } from "../user/user-handler";
import { mirrorMessageUpdate } from "../envelope/envelope-service";
import { createLogger } from "../libs/logger";

const logger = createLogger("call/service");

export const RING_TIMEOUT = 45000;
const CALLER_GRACE = 15000;
const PARTICIPANT_GRACE = 60000;
const SWEEP_INTERVAL = 5000;
const RINGING = { $lt: MessageStatus.ACCEPTED };
const LIVE = { type: "call", call: { $exists: true } } as const;

function isRinging(status?: MessageStatus) {
  return (status ?? MessageStatus.SENT) < MessageStatus.ACCEPTED;
}

function ago(milliseconds: number) {
  return new Date(Date.now() - milliseconds);
}

export async function isBusy(userId: string) {
  const id = new Types.ObjectId(userId);
  return Boolean(await Message.model.exists({ ...LIVE, $or: [{ userId: id }, { "call.receiverId": id }] }));
}

export function ringingCallsFor(userId: string) {
  return Message.model
    .find({ ...LIVE, "call.receiverId": userId, "call.acceptedAt": null, "call.ringUntil": { $gt: new Date() } })
    .lean();
}

export function incomingPayload({ call, ...message }: IMessageDoc) {
  return { ...message, callerPeerId: call?.peerId };
}

const PUSH_TITLES: Record<CallOutcome, (caller: string) => string> = {
  missed: (caller) => `Missed call from ${caller}`,
  declined: (caller) => `You declined a call from ${caller}`,
  answered: () => "Call answered on another device",
};

function pushCall(user: User, caller = "Someone", data: ICallPushData) {
  const title = data.outcome ? PUSH_TITLES[data.outcome](caller) : `${caller} is calling`;
  user.notification.send({ title, data: { ...data, uri: `/${data.conversationId}` } }).catch((err: Error) => {
    logger.warn("Call push failed for %s: %s", user.id, err.message);
  });
}

export async function ring(message: IMessage, caller: User, receiver: User) {
  io.to(receiver.id).emit(CallEvent.MAKE, incomingPayload(message.toObject()));
  if (await isPresent(receiver.id)) {
    return;
  }
  await Message.model.updateOne({ ...LIVE, _id: message._id }, { "call.pushed": true });
  pushCall(receiver, caller.name, { kind: "call", messageId: message.id, conversationId: String(message.conversationId) });
}

export async function hasRivalCall(message: IMessage, receiverId: Types.ObjectId) {
  const users = [message.userId, receiverId];
  return Boolean(
    await Message.model.exists({
      ...LIVE,
      _id: { $lt: message._id },
      $or: [{ userId: { $in: users } }, { "call.receiverId": { $in: users } }],
    }),
  );
}

async function participants(message: IMessageDoc) {
  const conversation = await Conversation.findOne({ _id: message.conversationId });
  return conversation?.attributes.usersId ?? [message.userId];
}

async function publish(message: IMessage, usersId: Types.ObjectId[]) {
  const update = { _id: message._id, conversationId: message.conversationId, status: message.status, size: message.size };
  for (const userId of usersId) {
    io.to(String(userId)).emit(MessageEvent.UPDATE, update);
  }
  const conversation = await Conversation.findOne({ _id: message.conversationId });
  if (conversation) {
    mirrorMessageUpdate(conversation, message);
  }
}

async function pushOutcome(message: IMessageDoc, receiverId: Types.ObjectId, outcome: CallOutcome, wasPushed: boolean) {
  if (!wasPushed && (outcome !== "missed" || (await isPresent(String(receiverId))))) {
    return;
  }
  const [receiver, caller] = await Promise.all([User.findById(receiverId), User.findById(message.userId, "name tmpName")]);
  if (receiver && caller) {
    pushCall(receiver, caller.name, {
      kind: "call-end",
      messageId: String(message._id),
      conversationId: String(message.conversationId),
      outcome,
    });
  }
}

export async function acceptCall(messageId: string, userId: string) {
  const message = await Message.model.findOneAndUpdate(
    {
      ...LIVE,
      _id: messageId,
      status: RINGING,
      "call.receiverId": userId,
      "call.acceptedAt": null,
      "call.ringUntil": { $gt: new Date() },
    },
    { status: MessageStatus.ACCEPTED, "call.acceptedAt": new Date() },
    { new: true },
  );
  if (message) {
    await publish(message, await participants(message));
    if (message.call?.pushed) {
      await pushOutcome(message, message.call.receiverId, "answered", true);
    }
  }
  return message;
}

function finalStatus(message: IMessageDoc, endedBy?: string) {
  if (!isRinging(message.status)) {
    return message.status;
  }
  const byReceiver = endedBy !== undefined && endedBy !== String(message.userId);
  return byReceiver ? MessageStatus.REJECTED : MessageStatus.MISSED;
}

function finalDuration(message: IMessageDoc, reported?: number) {
  const acceptedAt = message.call?.acceptedAt;
  const measured = acceptedAt ? Math.floor((Date.now() - acceptedAt.getTime()) / 1000) : 0;
  const duration = reported && reported > 0 ? Math.floor(reported) : measured;
  return Math.max(message.size ?? 0, duration);
}

const END_ATTEMPTS = 3;

export async function endCall(messageId: string, endedBy?: string, reportedDuration?: number) {
  for (let attempt = 0; attempt < END_ATTEMPTS; attempt++) {
    const current = await Message.model.findOne({ _id: messageId, type: "call" }).lean();
    if (!current) {
      return;
    }
    const wasRinging = isRinging(current.status);
    if (!current.call && !wasRinging && reportedDuration === undefined) {
      return;
    }
    const status = finalStatus(current, endedBy);
    const changes = wasRinging ? { status } : { size: finalDuration(current, reportedDuration) };
    const message = await Message.model.findOneAndUpdate(
      { _id: messageId, status: current.status, call: { $exists: Boolean(current.call) } },
      { $set: changes, $unset: { call: 1 } },
      { new: true },
    );
    if (!message) {
      continue;
    }
    const usersId = await participants(current);
    const ended: ICallRef = { messageId, conversationId: String(current.conversationId) };
    for (const userId of usersId) {
      io.to(String(userId)).emit(CallEvent.DISCONNECT, ended);
    }
    await publish(message, usersId);
    if (wasRinging && current.call) {
      const outcome = status === MessageStatus.REJECTED ? "declined" : "missed";
      await pushOutcome(current, current.call.receiverId, outcome, Boolean(current.call.pushed));
    }
    return;
  }
  logger.warn("Gave up ending call %s after concurrent updates", messageId);
}

export async function onParticipantConnect(userId: string) {
  await Promise.all([
    Message.model.updateMany({ ...LIVE, userId }, { $unset: { "call.callerLeftAt": 1 } }),
    Message.model.updateMany({ ...LIVE, "call.receiverId": userId }, { $unset: { "call.receiverLeftAt": 1 } }),
  ]);
}

export async function onParticipantDisconnect(userId: string) {
  if (io.sockets.adapter.rooms.has(userId)) {
    return;
  }
  const now = new Date();
  await Promise.all([
    Message.model.updateMany({ ...LIVE, userId, "call.callerLeftAt": null }, { "call.callerLeftAt": now }),
    Message.model.updateMany({ ...LIVE, "call.receiverId": userId, "call.receiverLeftAt": null }, { "call.receiverLeftAt": now }),
  ]);
}

function staleCalls() {
  return Message.model
    .find(
      {
        ...LIVE,
        $or: [
          { "call.acceptedAt": null, "call.ringUntil": { $lte: new Date() } },
          { "call.acceptedAt": null, "call.callerLeftAt": { $lte: ago(CALLER_GRACE) } },
          { "call.acceptedAt": { $ne: null }, "call.callerLeftAt": { $lte: ago(PARTICIPANT_GRACE) } },
          { "call.acceptedAt": { $ne: null }, "call.receiverLeftAt": { $lte: ago(PARTICIPANT_GRACE) } },
        ],
      },
      "_id userId call",
    )
    .lean();
}

async function sweep() {
  for (const message of await staleCalls()) {
    const callerLeft = !message.call?.acceptedAt && message.call?.callerLeftAt;
    await endCall(String(message._id), callerLeft ? String(message.userId) : undefined);
  }
}

async function closeOrphanedCalls() {
  const { modifiedCount } = await Message.model.updateMany(
    { type: "call", status: RINGING, call: { $exists: false } },
    { status: MessageStatus.MISSED },
  );
  if (modifiedCount) {
    logger.info("Marked %d interrupted calls as missed", modifiedCount);
  }
}

export async function startCallSweeper() {
  await closeOrphanedCalls();
  setInterval(() => {
    sweep().catch((err: Error) => logger.error("Call sweep failed: %s", err.message));
  }, SWEEP_INTERVAL);
}
