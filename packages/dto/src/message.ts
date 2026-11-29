// Generated from proto/v1/message.proto; re-exported so callers keep importing it from here.
export { MessageStatus } from "@yacs/dto/proto/message";

export const MESSAGE_TYPES = ["message", "info", "image", "file", "call"] as const;

export type MessageType = (typeof MESSAGE_TYPES)[number];

export function isMessageType(value: unknown): value is MessageType {
  return MESSAGE_TYPES.includes(value as MessageType);
}

export interface IMessageReadPayload {
  conversation: string;
  messages: string[];
}
