export enum CallStatus {
  CONNECTING = "connecting",
  JOINING = "joining",
  CONNECTED = "connected",
}

export enum Types {
  SET = "@call/set",
  STATUS = "@call/status",
}

export type AudioRoute = "earpiece" | "speaker";

export interface ICallState {
  active: boolean;
  muted: boolean;
  audioRoute?: AudioRoute;
  messageId?: string;
  conversationId?: string;
  remotePeerId?: string;
  status: CallStatus;
  type: "incoming" | "outgoing";
  duration: number;
  error?: string;
}

interface IStatus {
  type: Types.STATUS;
  payload: CallStatus;
}

interface ISet {
  type: Types.SET;
  payload: Partial<ICallState>;
}

export type CallAction = IStatus | ISet;
