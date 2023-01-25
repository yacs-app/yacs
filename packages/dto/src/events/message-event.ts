export enum MessageEvent {
    CREATE = "mc",
    DELETE = "md",
    DELETE_ALL = "mD",
    UPDATE = "mu",
    TYPING = "mt",
    READ = "mr",
}

export interface IMessageReadPayload {
    conversation: string;
    messages: string[];
}
