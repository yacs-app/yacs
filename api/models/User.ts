import {
    Document, Schema, model, Types, FilterQuery
} from "mongoose";
import Notification from "./Notification";
import { io } from "../server";
import Conversation from "./Conversation";
import { PushSubscription } from "web-push";
import { UAParser } from "ua-parser-js";
import SocketEvents from "../socket-events";
import bcrypt from "bcrypt";
import * as jwt from "../libs/jwt";

export interface INotificationSetting {
    message: boolean;
    online: boolean;
    accept: boolean;
}
interface IDeviceProps {
    isOnline: boolean;
    ip: string;
    os: IUAParser.IOS;
    browser: IUAParser.IBrowser;
    notification?: PushSubscription;
}
export interface IDevice extends Document, IDeviceProps {}
interface IGeoLocation {
    type: "Point";
    coordinates: [number, number];
}
export interface IUserProps {
    name?: string;
    tmpName?: string;
    about: string;
    isGuest: boolean;
    username: string;
    password?: string;
    email: string;
    isOnline: boolean;
    lastSeen: Date;
    isInstalled: boolean;
    notificationSetting?: INotificationSetting;
    devices: Types.DocumentArray<IDevice>;
    isPublic: boolean;
    photo?: { thumb: string; large: string };
    location?: IGeoLocation;
    allowDiscover: boolean;
}
export interface IUser extends Document, IUserProps {
    createdAt: Date;
    updatedAt: Date;
}

const deviceSchema = new Schema<IDevice>({
    isOnline: Boolean,
    ip: String,
    os: Object,
    browser: Object,
    notification: Object
});
const locationSchema = new Schema(
    {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: {
            type: [Number],
            required: true
        }
    },
    { id: false, _id: false }
);

const schema = new Schema<IUser>(
    {
        name: String,
        tmpName: String,
        username: String,
        password: String,
        email: String,
        isGuest: { type: Boolean, default: true },
        isOnline: Boolean,
        photo: {
            thumb: String,
            large: String
        },
        lastSeen: {
            type: Date,
            default: Date.now
        },
        about: String,
        notificationSetting: Object,
        devices: [deviceSchema],
        isInstalled: Boolean,
        isPublic: Boolean,
        allowDiscover: Boolean,
        location: locationSchema
    },
    {
        timestamps: true
    }
);
schema.index({ location: "2dsphere" });
type DeleteMessage = [SocketEvents.DeleteMessage, { _id: string; conversationId: string }];
type DeleteManyMessages = [SocketEvents.DeleteManyMessage, { conversationId: string; messages: string[] }];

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

    static createToken(device: IDevice) {
        return jwt.sign({ sub: device._id, iat: Date.now() });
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

    static async findOne(query: FilterQuery<IUserProps>, projection?: any) {
        const user = await this.model.findOne(query, projection);
        if (!user) {
            return null;
        }
        return new this(user);
    }

    static async findDeviceById(id: string) {
        const user = await this.findOne({ "devices._id": id });
        if (!user) {
            return [null, user!] as const;
        }
        return [user.attributes.devices.id(id), user!] as const;
    }

    static async* find(query: FilterQuery<IUserProps>, projection?: any) {
        for await (const user of this.model.find(query, projection).cursor()) {
            yield new this(user);
        }
    }

    static near(user: User, distance: number, projection?: any) {
        return this.find(
            {
                _id: { $ne: user._id },
                location: {
                    $near: {
                        $geometry: user.attributes.location!,
                        $maxDistance: distance
                    }
                }
            },
            projection
        );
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

    get devices() {
        return this.attributes.devices;
    }

    get location() {
        return this.attributes.location;
    }

    get isConnected() {
        return Boolean(io.sockets.adapter.rooms[this.id]);
    }

    async update(data: Partial<IUser>) {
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

    online(device: IDevice) {
        device.isOnline = true;
        this.attributes.isOnline = true;
        return this.save();
    }

    async offline(device: IDevice) {
        try {
            device.isOnline = false;
            const isOnline = this.devices.some((d) => d.isOnline);
            if (!isOnline) {
                this.attributes.isOnline = false;
                this.attributes.lastSeen = new Date();
            }
            await this.save();
            return isOnline;
        } catch (err) {
            return false;
        }
    }

    async save() {
        await this.attributes.save();
        return this;
    }

    async getConnectionsId() {
        const data = await Conversation.model
            .aggregate()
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
        const json = this.attributes.toJSON() as any;
        delete json.devices;
        if (json.password) {
            delete json.password;
            json.hasPassword = true;
        }
        if (!this.attributes.name) {
            json.name = this.attributes.tmpName;
            delete json.tmpName;
        }
        if (json.photo && json.photo.thumb) {
            json.avatar = json.photo.thumb;
        }
        return json;
    }

    async destroy() {
        const conversations = Conversation.find({ usersId: this._id });
        for await (const c of conversations) {
            await c.remove(this);
        }
        await this.attributes.remove();
    }

    emit(...args: EventEmitterTypes) {
        io.to(this.id).emit(args[0], args[1]);
    }

    sessionToken(device?: IDevice) {
        const id = device ? device.id : this.devices[0].id;
        return jwt.sign({ sub: id, iat: Date.now() });
    }

    async addDevice(ip: string, userAgent?: string) {
        const ua = userAgent ? User.parseUserAgent(userAgent) : {};
        const device = this.devices.create({
            ip,
            ...ua
        });
        this.devices.push(device);
        await this.save();
        return device;
    }

    async removeDevice(id: string) {
        const device = this.devices.id(id);
        if (!device) {
            return this;
        }
        device.remove();
        return this.save();
    }

    async createSession(ip: string, userAgent: string) {
        const device = await this.addDevice(ip, userAgent);
        return jwt.sign({ sub: device._id, iat: Date.now() });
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
