export enum MessageStatus {
    SENDING = 0,
    SENT = 1,
    DELIVERED = 2,
    SEEN = 3,
    ACCEPTED = 4,
    CANCELLED = 6,
    PROGRESS = 7,
    COMPLETED = 8,
    DECLINED = 9,
}

export enum Types {
    ADD = "m/a",
    SET = "m/s",
    REMOVE = "m/r",
    UPDATE = "m/u",
    UPDATE_KEY = "m/uk",
    PREPEND = "m/p",
    UPDATE_OR_APPEND = "m/ap",
    REMOVE_ALL = "m/ra",
}
