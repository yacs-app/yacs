import { subDays } from "date-fns";
import { Types, isValidObjectId, model, type ProjectionType, type QueryFilter } from "mongoose";
import { UAParser } from "ua-parser-js";
import * as jwt from "../libs/jwt";
import { discover, retention } from "../config";
import Notification from "./user-notification";
import type { IDevice } from "./device-schema";
import { type IUser, type IUserDoc, type IUserProps, schema } from "./user-schema";
import { io } from "../server";
import { daily } from "../libs/scheduler";
import type { MessageEvent } from "@yacs/dto/events";
import { Permission } from "./permission";
import { toArray } from "../libs/iterator";

interface DeletedMessage {
  _id: string;
  conversationId: string;
}

interface DeletedMessages {
  conversationId: string;
  messages: string[];
}

type DeleteMessage = [MessageEvent.DELETE, DeletedMessage];
type DeleteManyMessages = [MessageEvent.DELETE_ALL, DeletedMessages];

type EventEmitterTypes = DeleteMessage | DeleteManyMessages;

export interface UserPayload extends Omit<IUserDoc, "devices" | "password" | "tmpName"> {
  hasPassword?: boolean;
  avatar?: string;
}

export interface LeanUser {
  _id: Types.ObjectId;
}

interface UserDevices extends LeanUser {
  devices: LeanUser[];
}

export interface UserDevice {
  userId: string;
  deviceId: string;
}

export interface DeviceOwner {
  user: User;
  device: IDevice;
}
export class User {
  public static readonly model = model<IUserDoc>("User", schema);

  public readonly notification: Notification;

  constructor(
    public readonly attributes: IUser,
    public isAuthenticated?: boolean,
  ) {
    this.notification = new Notification(this);
  }

  get can() {
    return new Permission(this);
  }

  static async cleanup() {
    for await (const user of this.find({
      email: { $exists: false },
      lastSeen: { $lt: subDays(new Date(), retention.guestDays) },
    })) {
      await user.destroy();
    }
  }

  static async resetStatus() {
    await this.model.updateMany({ isOnline: true }, { isOnline: false, lastSeen: new Date() });
  }

  static parseUserAgent(agent: string) {
    const a = new UAParser(agent);
    const result = a.getResult();
    return {
      os: result.os,
      browser: result.browser,
    };
  }

  static async create(args: Partial<IUserProps>) {
    const user = await this.model.create(args);
    return new this(user);
  }

  static async findById(id: string | Types.ObjectId, fields?: ProjectionType<IUserDoc>) {
    const user = await this.model.findById(id, fields);
    if (!user) {
      return null;
    }
    return new this(user);
  }

  static async findOne(query: QueryFilter<IUserProps>, projection?: ProjectionType<IUserDoc>): Promise<User | null> {
    const user = await this.model.findOne(query, projection);
    if (!user) {
      return null;
    }
    return new this(user);
  }

  static async findDeviceById(id: string): Promise<DeviceOwner | null> {
    const user = await this.findOne({ "devices._id": id });
    const device = user?.devices.id(id);
    return user && device ? { user, device } : null;
  }

  static async *find(query: QueryFilter<IUserProps>, projection?: ProjectionType<IUserDoc>) {
    for await (const user of this.model.find(query, projection).cursor()) {
      yield new this(user);
    }
  }

  static async getDevicesOf(ids: Array<string | Types.ObjectId>) {
    const devices: UserDevice[] = [];
    for await (const user of this.model
      .find({ _id: { $in: ids } }, "devices._id")
      .lean<UserDevices[]>()
      .cursor()) {
      for (const device of user.devices) {
        devices.push({ userId: String(user._id), deviceId: String(device._id) });
      }
    }
    return devices;
  }

  static async findMapByIds<T extends LeanUser>(ids: Array<string | Types.ObjectId>, projection?: ProjectionType<IUserDoc>) {
    const users = new Map<string, T>();
    if (!ids.length) {
      return users;
    }
    for await (const user of this.model
      .find({ _id: { $in: ids } }, projection)
      .lean<T[]>()
      .cursor()) {
      users.set(String(user._id), user);
    }
    return users;
  }

  /**
   * Users who currently appear in Nearby: discovery on and refreshed within
   * `discover.ttlDays` (DISCOVER_TTL_DAYS). Older settings are treated as off (as the client does).
   */
  static get discoverable(): QueryFilter<IUserProps> {
    return {
      "discover.enabled": true,
      "discover.updatedAt": { $gte: subDays(new Date(), discover.ttlDays) },
    };
  }

  /**
   * Finds a user that `currentUser` may start a conversation with: anyone public
   * or currently discoverable (nearby), excluding `currentUser` themselves.
   */
  static findConnectable(currentUser: User, idOrUsername: string) {
    const target: QueryFilter<IUserProps> = isValidObjectId(idOrUsername) ? { _id: idOrUsername } : { username: idOrUsername };
    return this.findOne({
      $and: [{ _id: { $ne: currentUser._id } }, { $or: [{ isPublic: true }, this.discoverable] }, target],
    });
  }

  static labels(): Promise<string[]> {
    return this.model.distinct("label");
  }

  static near(user: User, distance: number, query: QueryFilter<IUserProps>, projection?: ProjectionType<IUserDoc>) {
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
      projection,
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
    if (data.username && (await User.model.exists({ username: data.username, _id: { $ne: this._id } }))) {
      throw new Error("Username can't assign");
    }
    await this.attributes.updateOne(data.name ? { ...data, tmpName: undefined } : data);
    return this;
  }

  async setOnline(isOnline: boolean) {
    const lastSeen = isOnline ? this.lastSeen : new Date();
    const result = await User.model.updateOne(
      { _id: this._id, isOnline: { $ne: isOnline } },
      isOnline ? { isOnline } : { isOnline, lastSeen },
    );
    return result.modifiedCount > 0 ? { lastSeen } : undefined;
  }

  async save() {
    await this.attributes.save();
    return this;
  }

  async *getConnectionsId(): AsyncIterableIterator<Types.ObjectId> {
    const { Conversation } = await import("../conversation/conversation-model");
    yield* Conversation.getPeerIds(this._id);
  }

  async getConnections() {
    const ids = await toArray(this.getConnectionsId());
    return User.find({ _id: { $in: ids } });
  }

  payload(): UserPayload {
    const { devices, password, tmpName, ...json } = this.attributes.toJSON();
    return {
      ...json,
      name: json.name || tmpName,
      ...(password && { hasPassword: true }),
      ...(json.photo?.thumb && { avatar: json.photo.thumb }),
    };
  }

  async destroy() {
    const { Conversation } = await import("../conversation/conversation-model");
    const conversations = Conversation.find({ usersId: this._id });
    for await (const c of conversations) {
      await c.remove(this);
    }
    await this.attributes.deleteOne();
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

  async removeDevice(id: string | Types.ObjectId) {
    const device = this.devices.find((d) => d._id?.toString() === id.toString());
    if (!device) {
      return this;
    }
    device.deleteOne();
    const { PendingEnvelope } = await import("../envelope/envelope-model");
    await PendingEnvelope.deleteForDevice(device._id);
    return this.save();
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
