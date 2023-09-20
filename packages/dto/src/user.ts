/* eslint-disable max-classes-per-file */
import proto from "protobufjs/light.js";
const { Message: Schema, Type, Field } = proto;
import { Photo } from "./photo";

@Type.d("User")
export class User extends Schema<User> {
    @Field.d(0, "string", "required")
    _id!: string;

    @Field.d(1, "string", "required")
    name!: string;

    @Field.d(2, "bool", "required")
    isOnline!: boolean;

    @Field.d(3, "bool")
    isGuest!: boolean;

    @Field.d(5, "string")
    lastSeen!: string;

    @Field.d(6, "bool")
    isPublic!: boolean;

    @Field.d(7, Photo)
    photo?: Photo;

    @Field.d(8, "string")
    about?: string;

    label?: string[];
}

@Type.d("Users")
export class Users extends Schema<Users> {
    @Field.d(1, User, "repeated")
    public data: User[];

    constructor(users: User[]) {
        super();
        this.data = users;
    }
}
