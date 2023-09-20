/* eslint-disable max-classes-per-file */
import proto from "protobufjs/light.js";
const { Message: Schema, Type, Field } = proto;
import { User } from "./user";

enum MessageTypes {
    message = "message",
    info = "info",
    image = "image",
    file = "file",
    call = "call",
}

@Type.d("ParentMessage")
export class ParentMessage extends Schema<ParentMessage> {
    @Field.d(1, "string")
    public _id!: string;

    @Field.d(2, "string")
    public text!: string;
}

@Type.d("Message")
export class Message extends Schema<Message> {
    @Field.d(1, "string", "required")
    _id!: string;

    @Field.d(2, "string", "required")
    text!: string;

    @Field.d(3, "uint32")
    status!: number;

    @Field.d(4, User)
    user?: User;

    @Field.d(5, "string")
    file?: string;

    @Field.d(6, "string")
    conversationId!: string;

    @Field.d(7, "bool", "optional", false)
    isAuthor!: boolean;

    @Field.d(8, "string", "optional")
    type!: MessageTypes;

    @Field.d(9, "string")
    createdAt!: string;

    @Field.d(10, ParentMessage)
    parent?: ParentMessage;

    @Field.d(11, "string")
    thumb?: string;

    @Field.d(12, "string")
    mime?: string;

    @Field.d(13, "int32")
    size?: number;
}

@Type.d("Messages")
export class Messages extends Schema<Messages> {
    @Field.d(1, Message, "repeated")
    data?: Message[];

    constructor(messages: Message[]) {
        super();
        this.data = messages;
    }
}
