export enum CallStatus {
    PENDING = "pending",
    CONNECTED = "connected",
}

export enum Types {
    ACTIVE = "@call/active",
    CONNECT = "@call/connect",
    DISCONNECT = "@call/disconnect",
    DECLINE = "@call/decline"
}

export interface ICallState {
    active: boolean;
    messageId?: string;
    conversationId?: string;
    status: CallStatus;
    type: "incoming" | "outgoing";
}

interface IActive {
    type: Types.ACTIVE;
    payload: false | { conversationId: string, messageId: string };
}

interface IConnect {
    type: Types.CONNECT;
}

interface IDisconnect {
    type: Types.DISCONNECT;
}

export type CallAction = IActive | IConnect | IDisconnect;
