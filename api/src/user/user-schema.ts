import { Schema, type Types, type HydratedDocument } from "mongoose";

import { deviceSchema, type IDevice, type IDeviceDoc } from "./device-schema";
import { type IGeoLocation, locationSchema } from "./location-schema";

export interface IPhoto {
  thumb: string;
  large: string;
}

export interface IDiscoverSetting {
  enabled: boolean;
  updatedAt: Date;
}

export interface INotificationSetting {
  message: boolean;
  online: boolean;
  accept: boolean;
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
  notificationSetting?: INotificationSetting;
  devices: Types.DocumentArray<IDeviceDoc, IDevice>;
  isPublic: boolean;
  photo?: IPhoto;
  location?: IGeoLocation;
  discover: IDiscoverSetting;
  label: string[];
}

export interface IUserDoc extends IUserProps {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
export type IUser = HydratedDocument<IUserDoc>;
export const schema = new Schema<IUserDoc>(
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
      large: String,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    about: String,
    notificationSetting: Object,
    devices: [deviceSchema],
    isPublic: Boolean,
    discover: {
      enabled: Boolean,
      updatedAt: Date,
    },
    label: [String],
    location: locationSchema,
  },
  {
    timestamps: true,
  },
);
schema.index({ location: "2dsphere" });
