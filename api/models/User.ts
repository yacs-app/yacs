import { Document, Schema, model, Types } from "mongoose";
import Notification from "./Notification";
import { io } from "../server";
import Conversation from "./Conversation";
import { PushSubscription } from "web-push";
import { UAParser } from "ua-parser-js";
import * as jwt from "../libs/jwt";
import { AuthenticationError } from "../errors";


export interface INotificationSetting {
    subscription?: PushSubscription;
    message: boolean;
    online: boolean;
    accept: boolean;
}

export interface ISession extends Document {
    
}

export interface IUser extends Document {
    name: string;
    password?: string;
    isOnline: boolean;
    lastSeen: Date;
    createdAt: Date;
    updatedAt: Date;
    notificationSetting?: INotificationSetting;
    isInstalled: boolean;
    device: {
        os: IUAParser.OS,
        browser: IUAParser.BROWSER
    }
    sessions: Types.DocumentArray<ISession>;
}

const schema = new Schema({
    name: String,
    password: String,
    isOnline: Boolean,
    lastSeen: {
        type: Date,
        default: Date.now
    },
    notificationSetting: Object,
    device: Object,
    isInstalled: Boolean,
}, {
    timestamps: true
});

export default class User {
    public static readonly model = model<IUser>("User", schema);
    public readonly notification: Notification;
  
    static parseUserAgent(agent: string) {
        const a = new UAParser(agent);
        const result = a.getResult()
        return {
            os: result.os,
            browser: result.browser
        }
    }
    
    static async create(args: Record<string, any>) {
        if (args.userAgent) {
            args.device = User.parseUserAgent(args.userAgent);
            delete args.userAgent;
        }
        const user = await this.model.create(args);
        return new this(user);
    }
    
    static async findById(id: string) {
        const user = await this.model.findById(id);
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
        return users.map(user => new this(user));
    }
    
    static async authenticate(token: string) {
        const payload = jwt.verify(token);
        if (!payload) {
            throw new AuthenticationError("Invalid token");
        }
        const user = await this.model.findOne({"session._id": payload.sub});
        if (!user) {
            throw new AuthenticationError("Invalid user");
        }
        return new this(user, user.sessions.id(payload.sub));
    }
    
    static async login(token: string) {
        
    }
    
    constructor(public readonly attributes: IUser, public readonly session?: ISession) {
        this.notification = new Notification(this, session);
    }
    
    get _id() {
        return this.attributes._id;
    }
    
    get id() {
        return this.attributes.id;
    }
    
    get name() {
        return this.attributes.name;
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
        await this.attributes.updateOne(data);
        return this;
    }
    
    online() {
        this.attributes.isOnline = true;
        return this.save();
    }
    
    offline() {
        this.attributes.isOnline = false;
        this.attributes.lastSeen = new Date();
        return this.save()
    }
    
    async save() {
        await this.attributes.save();
        return this;
    }
    
    async getConnectionsId() {
        const data = await Conversation.model.aggregate()
            .match({
                "usersId": this._id
            })
            .unwind("usersId")
            .match({
                "usersId": { $ne: this._id}
            })
            .group({
                _id: "$usersId"
            }).project({
                _id: 1
            })
        return data.map(d => d._id);
    }
    
    async getConnections() {
        return User.find({ _id: { $in: await this.getConnectionsId() }});
    }
    
    toJSON() {
        return this.attributes.toJSON();
    }
}
