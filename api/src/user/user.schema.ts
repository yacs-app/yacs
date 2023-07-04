import { Schema, type Types, type Document, type ObjectId } from "mongoose";

import { deviceSchema, type IDevice } from "./device.schema";
import { type IGeoLocation, locationSchema } from "./location.schema";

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
    devices: Types.DocumentArray<IDevice>;
    isPublic: boolean;
    photo?: { thumb: string; large: string };
    location?: IGeoLocation;
    discover: {
        enabled: boolean;
        updatedAt: Date;
    };
    label: string[];
}

export interface IUser extends Document, IUserProps {
    _id: ObjectId;
    createdAt: Date;
    updatedAt: Date;
}
export const schema = new Schema<IUser>(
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
    }
);
schema.index({ location: "2dsphere" });
