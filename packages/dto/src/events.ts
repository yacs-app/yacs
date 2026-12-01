/**
 * Socket.io event names. Values are short codes to keep frames small; payload
 * and ack shapes live with their feature module (see `requests.ts` for the
 * request/ack contract).
 */

export enum ConnectionEvent {
  Disconnect = "disconnect",
  Connect = "connect",
  Error = "error",
}

export enum ConversationEvent {
  UPDATE = "vu",
  DELETE = "vd",
  CREATE = "vc",
}

export enum MessageEvent {
  CREATE = "mc",
  DELETE = "md",
  DELETE_ALL = "mD",
  UPDATE = "mu",
  TYPING = "mt",
  READ = "mr",
}

export enum UserEvent {
  UPDATE = "uu",
  STATUS = "us",
}

export enum CallEvent {
  MAKE = "cm",
  DISCONNECT = "cd",
  CONNECT = "cc",
  ANSWER = "ca",
}

export enum EnvelopeEvent {
  SEND = "es",
  RECEIVE = "eR",
  SYNC = "eS",
  ACK = "ea",
}

export enum PeerEvent {
  REGISTER = "pr",
  LIST = "pl",
  RESOLVE = "pR",
  TRANSFER_TICKET = "pt",
  TRANSFER_VERIFY = "pv",
  TRANSFER_OFFER = "po",
  TRANSFER_WITHDRAW = "pw",
}
