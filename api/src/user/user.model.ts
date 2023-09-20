import moment from "moment";
import { model } from "mongoose";
import type { FilterQuery, ObjectId } from "mongoose";
import { UAParser } from "ua-parser-js";
import * as jwt from "../libs/jwt";
import Notification from "./user.notification";
import type { IDevice } from "./device.schema";
import { schema } from "./user.schema";
import type { IUser, IUserProps } from "./user.schema";
import { io } from "../server";
import { daily } from "../libs/scheduler";
import type { MessageEvent } from "dto/events";
import { Permission } from "./permission";
import { toArray } from "../libs/iterator";

type DeleteMessage = [MessageEvent.DELETE, { _id: string; conversationId: string }];
type DeleteManyMessages = [MessageEvent.DELETE_ALL, { conversationId: string; messages: string[] }];

type EventEmitterTypes = DeleteMessage | DeleteManyMessages;
export default class User {
    public static readonly model = model<IUser>("User", schema);

    public readonly notification: Notification;

    constructor(public readonly attributes: IUser, public isAuthenticated?: boolean) {
        this.notification = new Notification(this);
    }

    get can() {
        return new Permission(this);
    }

    static async cleanup() {
        for await (const user of this.find({
            email: { $exists: false },
            lastSeen: { $lt: moment().subtract(30, "days") },
        })) {
            await user.destroy();
        }
    }

    static async resetStatus() {
        await User.model.updateMany({ isOnline: true }, { isOnline: false, lastSeen: new Date() });
    }

    static parseUserAgent(agent: string) {
        const a = new UAParser(agent);
        const result = a.getResult();
        return {
            os: result.os,
            browser: result.browser,
        };
    }

    static createToken(device: IDevice) {
        return jwt.sign({ sub: device.id, iat: Date.now() });
    }

    static async create(args: Partial<IUserProps>) {
        const user = await this.model.create(args as any);
        return new this(user);
    }

    static async findById(id: string | ObjectId, fields?: any) {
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

    static async *find(query: FilterQuery<IUserProps>, projection?: any) {
        for await (const user of this.model.find(query, projection).cursor()) {
            yield new this(user);
        }
    }

    static near(user: User, distance: number, query: FilterQuery<IUserProps>, projection?: any) {
        const loc = user.attributes.location!;
        return this.find(
            {
                _id: { $ne: user._id },
                location: {
                    $near: {
                        $geometry: { type: loc.type, coordinates: loc.coordinates },
                        $maxDistance: distance,
                    },
                },
                ...query,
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
        return io.sockets.adapter.rooms.has(this.id);
    }

    async update(data: Partial<IUser>) {
        if (data.username) {
            if (await User.model.count({ username: data.username, _id: { $ne: this._id } })) {
                throw new Error("Username can't assign");
            }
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

    async *getConnectionsId() {
        const { default: Conversation } = await import("../conversation/conversation.model");
        const data = Conversation.model
            .aggregate()
            .match({
                usersId: this._id,
            })
            .unwind("usersId")
            .match({
                usersId: { $ne: this._id },
            })
            .group({
                _id: "$usersId",
            })
            .project({
                _id: 1,
            });

        for await (const row of data) {
            yield row._id as ObjectId;
        }
    }

    async getConnections() {
        const ids = await toArray(this.getConnectionsId());
        return User.find({ _id: { $in: ids } });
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
        const { default: Conversation } = await import("../conversation/conversation.model");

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
            ...ua,
        });
        this.devices.push(device);
        await this.save();
        return device;
    }

    async removeDevice(id: string | ObjectId) {
        const device = this.devices.id(id);
        if (!device) {
            return this;
        }
        device.remove();
        return this.save();
    }

    async createSession(ip: string, userAgent: string) {
        const device = await this.addDevice(ip, userAgent);
        return jwt.sign({ sub: device.id, iat: Date.now() });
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

daily(() => {
    User.cleanup();
});
