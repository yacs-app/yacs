import type { CallAnswerRequest, CallAnswerResult } from "@yacs/dto/proto/call";
import type { Plain } from "./plain.js";

export interface ICallRef {
  messageId: string;
  conversationId: string;
}

export type CallOutcome = "missed" | "declined" | "answered";

export interface ICallPushData extends ICallRef {
  kind: "call" | "call-end";
  outcome?: CallOutcome;
}

// Shapes of the messages in proto/v1/call.proto.
export type ICallAnswerPayload = Plain<CallAnswerRequest>;
export type ICallAnswerResult = Plain<CallAnswerResult>;

export interface ICallDisconnectPayload {
  messageId: string;
  duration?: number;
}

export interface IIceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface IIceServersResponse {
  iceServers: IIceServer[];
}
