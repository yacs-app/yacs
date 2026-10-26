import { EnvelopeEvent, type IEnvelope } from "@yacs/dto/events";
import { Types } from "mongoose";
import { io } from "../server";
import User from "../user/User";
import { createLogger } from "../libs/logger";
import { toPlainObject } from "../libs/object";
import type { Conversation } from "../conversation/conversation-model";
import type { IMessage } from "../message/message-model";
import { PendingEnvelope } from "./envelope-model";

const logger = createLogger("envelope/service");

const RELAY_TIMEOUT = 5000;

interface DeviceOwner {
  userId: string;
  deviceId: string;
}

interface DeviceRef {
  _id: Types.ObjectId;
}

interface UserDevices {
  _id: Types.ObjectId;
  devices: DeviceRef[];
}

export function deviceRoom(deviceId: string) {
  return `device:${deviceId}`;
}

export async function getConversationDevices(conversation: Conversation): Promise<DeviceOwner[]> {
  const users = await User.model.find({ _id: { $in: conversation.attributes.usersId } }, "devices._id").lean<UserDevices[]>();
  return users.flatMap((user) => user.devices.map((device) => ({ userId: String(user._id), deviceId: String(device._id) })));
}

async function relay(deviceId: string, envelope: IEnvelope) {
  const room = deviceRoom(deviceId);
  if (!io.sockets.adapter.rooms.has(room)) {
    return false;
  }
  try {
    const acks = await io.to(room).timeout(RELAY_TIMEOUT).emitWithAck(EnvelopeEvent.RECEIVE, envelope);
    return acks.length > 0;
  } catch {
    return false;
  }
}

async function enqueue(deviceId: string, envelope: IEnvelope) {
  await PendingEnvelope.updateOne(
    { deviceId, envelopeId: envelope.id },
    { $setOnInsert: { conversationId: envelope.conversationId, envelope } },
    { upsert: true },
  );
}

export async function dispatchEnvelope(envelope: IEnvelope, deviceIds: string[]) {
  const queued: string[] = [];
  await Promise.all(
    deviceIds.map(async (deviceId) => {
      if (await relay(deviceId, envelope)) {
        return;
      }
      await enqueue(deviceId, envelope);
      queued.push(deviceId);
    }),
  );
  return queued;
}

export function mirrorMessage(conversation: Conversation, message: IMessage, exceptDeviceId?: string) {
  if (conversation.isGroup) {
    return false;
  }
  const envelope: IEnvelope = {
    id: message.id,
    kind: "message",
    conversationId: conversation.id,
    from: String(message.userId),
    createdAt: message.createdAt.toISOString(),
    payload: toPlainObject(message),
  };
  getConversationDevices(conversation)
    .then((devices) =>
      dispatchEnvelope(
        envelope,
        devices.map((d) => d.deviceId).filter((id) => id !== exceptDeviceId),
      ),
    )
    .catch((err) => {
      logger.error("Unable to mirror message %s %o", message.id, err);
    });
  return true;
}
