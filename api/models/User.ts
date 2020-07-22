import { Document, Schema, model } from "mongoose";
import Notification from "./Notification";
import { io } from "../server";
import Conversation from "./Conversation";
import { PushSubscription } from "web-push";
import { UAParser } from "ua-parser-js";
import SocketEvents from "../socket-events";
import bcrypt from "bcrypt";
import * as jwt from "../libs/jwt";

export interface INotificationSetting {
    subscription?: PushSubscription;
    message: boolean;
    online: boolean;
    accept: boolean;
}

export interface IUserProps {
    name?: string;
    tmpName?: string;
    username: string;
    password?: string;
    email: string;
    isOnline: boolean;
    lastSeen: Date;
    notificationSetting?: INotificationSetting;
    isInstalled: boolean;
    device: {
        ip: string,
        os: IUAParser.IOS,
        browser: IUAParser.IBrowser
    }
    isPublic: boolean;
    photo?: {thumb: string, large: string}
}
export interface IUser extends Document, IUserProps {
    createdAt: Date;
    updatedAt: Date;
}

const schema = new Schema({
    name: String,
    tmpName: String,
    username: String,
    password: String,
    email: String,
    isOnline: Boolean,
    photo: {
        thumb: String,
        large: String
    },
    lastSeen: {
        type: Date,
        default: Date.now
    },
    notificationSetting: Object,
    device: Object,
    isInstalled: Boolean,
    isPublic: Boolean
}, {
    timestamps: true
});

interface ICreateUserProps {
    name: string;
    userAgent: string;
    ip: string;
}

type DeleteMessage = [SocketEvents.DeleteMessage, { _id: string, conversationId: string }];
type DeleteManyMessages = [SocketEvents.DeleteManyMessage, { conversationId: string, messages: string[] }]

type EventEmitterTypes = DeleteMessage | DeleteManyMessages;

export default class User {
    public static readonly model = model<IUser>("User", schema);

    public readonly notification: Notification;

    constructor(public readonly attributes: IUser, public isAuthenticated?: boolean) {
        this.notification = new Notification(this);
    }

    static parseUserAgent(agent: string) {
        const a = new UAParser(agent);
        const result = a.getResult();
        return {
            os: result.os,
            browser: result.browser
        };
    }

    static async create(args: Partial<IUserProps>) {
        const user = await this.model.create(args as any);
        return new this(user);
    }

    static async findById(id: string, fields?: any) {
        const user = await this.model.findById(id, fields);
        if (!user) {
            return null;
        }
        return new this(user);
    }

    static async findOne(...args: any[]) {
        const user = await this.model.findOne(...args);
        if (!user) {
            return null;
        }
        return new this(user);
    }

    static async find(...args: any[]) {
        const users = await this.model.find(...args);
        return users.map((user) => new this(user));
    }

    get _id() {
        return this.attributes._id;
    }

    get id() {
        return this.attributes.id;
    }

    get name() {
        return this.attributes.name || this.attributes.tmpName;
    }

    get lastSeen() {
        return this.attributes.lastSeen;
    }

    get isOnline() {
        return this.attributes.isOnline;
    }

    get isConnected() {
        return Boolean(io.sockets.adapter.rooms[this.id]);
    }

    async update(data: Record<string, any>) {
        if (data.username) {
            if (await User.model.count({ username: data.username, _id: { $ne: this._id } })) {
                throw new Error("Username can't assign");
            }
        }
        if (data.password) {
            data.password = await bcrypt.hash(data.password, 10);
        }
        if (data.name) {
            data.tmpName = undefined;
        }
        await this.attributes.update(data);
        return this;
    }

    online() {
        this.attributes.isOnline = true;
        return this.save();
    }

    offline() {
        this.attributes.isOnline = false;
        this.attributes.lastSeen = new Date();
        return this.save();
    }

    async save() {
        await this.attributes.save();
        return this;
    }

    async getConnectionsId() {
        const data = await Conversation.model.aggregate()
            .match({
                usersId: this._id
            })
            .unwind("usersId")
            .match({
                usersId: { $ne: this._id }
            })
            .group({
                _id: "$usersId"
            })
            .project({
                _id: 1
            });
        return data.map((d) => d._id);
    }

    async getConnections() {
        return User.find({ _id: { $in: await this.getConnectionsId() } });
    }

    payload() {
        const json = this.attributes.toJSON();
        delete json.device;
        if (json.password) {
            delete json.password;
            json.hasPassword = true;
        }
        json.authenticated = this.isAuthenticated;
        if (!this.attributes.name) {
            json.name = this.attributes.tmpName;
            delete json.tmpName;
        }
        if (json.email) {
            json.verified = true;
            delete json.email;
        }
        if (json.photo && json.photo.thumb) {
            json.avatar = json.photo.thumb;
        }
        return json;
    }

    async destroy() {
        const conversations = await Conversation.find({ usersId: this._id });
        for (const c of conversations) {
            await c.remove(this);
        }
        await this.attributes.remove();
    }

    emit(...args: EventEmitterTypes) {
        io.to(this.id).emit(args[0], args[1]);
    }

    authToken(auth?: boolean) {
        return jwt.sign({ sub: this.id, auth, iat: Date.now() });
    }

    toJSON() {
        const json = this.attributes.toJSON();
        delete json.password;
        if (!json.name) {
            json.name = json.tmpName;
            delete json.tmpName;
        }
        return json;
    }
}
