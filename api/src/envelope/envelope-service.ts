import { EnvelopeEvent, type IEnvelope } from "@yacs/dto/events";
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

export async function dispatchEnvelope(envelope: IEnvelope, deviceIds: string[]) {
  const queued: string[] = [];
  await Promise.all(
    deviceIds.map(async (deviceId) => {
      if (await relay(deviceId, envelope)) {
        return;
      }
      await PendingEnvelope.enqueue(deviceId, envelope);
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
