export enum MessageStatus {
  SENDING = 0,
  SENT = 1,
  DELIVERED = 2,
  SEEN = 3,
  ACCEPTED = 4,
  REJECTED = 5,
  CANCELLED = 6,
  PROGRESS = 7,
  COMPLETED = 8,
  DECLINED = 9,
  MISSED = 10,
}

export const MESSAGE_TYPES = ["message", "info", "image", "file", "call"] as const;

export type MessageType = (typeof MESSAGE_TYPES)[number];

export function isMessageType(value: unknown): value is MessageType {
  return MESSAGE_TYPES.includes(value as MessageType);
}
