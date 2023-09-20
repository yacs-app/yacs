/* eslint-disable max-classes-per-file */
import proto from "protobufjs/light.js";

import { Message, ParentMessage } from "./message";
import { User } from "./user";
const { Message: Schema, Type, Field } = proto;
@Type.d("Conversation")
export class Conversation extends Schema<Conversation> {
    @Field.d(1, "string", "required")
    public _id!: string;

    @Field.d(2, "bool")
    public isGroup!: boolean;

    @Field.d(3, "bool")
    public isPublic!: boolean;

    @Field.d(4, "string", "optional")
    public name?: string;

    @Field.d(5, "string", "optional")
    public code?: string;

    @Field.d(6, "string", "optional")
    public userId?: string;

    @Field.d(7, Message, "repeated")
    public messages?: Message[];

    @Field.d(8, User, "optional")
    public user?: User;

    @Field.d(9, "string", "required")
    public createdAt!: string;

    @Field.d(10, "string", "required")
    updatedAt!: string;

    @Field.d(11, ParentMessage)
    reply?: ParentMessage;

    @Field.d(12, "string", "repeated")
    unreads?: string[];
}

@Type.d("Conversations")
export class Conversations extends Schema<Conversations> {
    @Field.d(1, Conversation, "repeated")
    data?: Conversation[];
}
