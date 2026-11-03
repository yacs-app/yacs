export enum CallEvent {
  MAKE = "cm",
  DISCONNECT = "cd",
  CONNECT = "cc",
  ANSWER = "ca",
}

export interface ICallRef {
  messageId: string;
  conversationId: string;
}

export type CallOutcome = "missed" | "declined" | "answered";

export interface ICallPushData extends ICallRef {
  kind: "call" | "call-end";
  outcome?: CallOutcome;
}

export interface IIceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface IIceServersResponse {
  iceServers: IIceServer[];
}
