/* eslint-disable max-classes-per-file */
import { Message as Schema, Type, Field } from "protobufjs/light";
import { Photo } from "./photo";

@Type.d("User")
export class User extends Schema<User> {
    @Field.d(1, "string")
    _id!: string;

    @Field.d(2, "string")
    name!: string;

    @Field.d(3, "bool")
    isGuest!: boolean;

    @Field.d(4, "bool")
    isOnline!: boolean;

    @Field.d(5, "string")
    lastSeen!: string;

    @Field.d(6, "bool", "required")
    isPublic!: boolean;

    @Field.d(7, "string")
    avatar?: string;

    @Field.d(8, Photo)
    photo?: Photo;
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
