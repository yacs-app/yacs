import type { AnyEnvelope, MessageEnvelope } from "@yacs/dto/envelope";
import { EnvelopeEvent } from "@yacs/dto/events";
import { encodeEnvelope } from "@yacs/dto/envelope";
import { io } from "../server";
import User from "../user/User";
import { createLogger } from "../libs/logger";
import { toPlainObject } from "../libs/object";
import type { Conversation } from "../conversation/conversation-model";
import type { IMessage } from "../message/message-model";
import { PendingEnvelope } from "./envelope-model";

const logger = createLogger("envelope/service");

const RELAY_TIMEOUT = 5000;

export function deviceRoom(deviceId: string) {
  return `device:${deviceId}`;
}

export function getConversationDevices(conversation: Conversation) {
  return User.getDevicesOf(conversation.attributes.usersId);
}

async function relay(deviceId: string, envelope: AnyEnvelope) {
  const room = deviceRoom(deviceId);
  if (!io.sockets.adapter.rooms.has(room)) {
    return false;
  }
  try {
    const acks = await io.to(room).timeout(RELAY_TIMEOUT).emitWithAck(EnvelopeEvent.RECEIVE, encodeEnvelope(envelope));
    return acks.length > 0;
  } catch {
    return false;
  }
}

type Enqueue = (deviceId: string, envelope: AnyEnvelope) => Promise<void>;

async function dispatch(envelope: AnyEnvelope, deviceIds: string[], enqueue: Enqueue) {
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

export function dispatchEnvelope(envelope: AnyEnvelope, deviceIds: string[]) {
  return dispatch(envelope, deviceIds, (deviceId, queued) => PendingEnvelope.enqueue(deviceId, queued));
}

function messageEnvelope(conversation: Conversation, message: IMessage): MessageEnvelope {
  return {
    id: message.id,
    kind: "message",
    conversationId: conversation.id,
    from: String(message.userId),
    createdAt: message.createdAt.toISOString(),
    payload: toPlainObject(message),
  };
}

function mirror(conversation: Conversation, message: IMessage, enqueue: Enqueue, exceptDeviceId?: string) {
  if (conversation.isGroup) {
    return false;
  }
  const envelope = messageEnvelope(conversation, message);
  getConversationDevices(conversation)
    .then((devices) =>
      dispatch(
        envelope,
        devices.map((d) => d.deviceId).filter((id) => id !== exceptDeviceId),
        enqueue,
      ),
    )
    .catch((err) => {
      logger.error("Unable to mirror message %s %o", message.id, err);
    });
  return true;
}

export function mirrorMessage(conversation: Conversation, message: IMessage, exceptDeviceId?: string) {
  return mirror(conversation, message, (deviceId, envelope) => PendingEnvelope.enqueue(deviceId, envelope), exceptDeviceId);
}

export function mirrorMessageUpdate(conversation: Conversation, message: IMessage) {
  return mirror(conversation, message, (deviceId, envelope) => PendingEnvelope.enqueueLatest(deviceId, envelope));
}
