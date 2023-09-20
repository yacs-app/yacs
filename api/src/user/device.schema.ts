import { Schema } from "mongoose";
import type { ObjectId, Document } from "mongoose";
import type { PushSubscription } from "web-push";

interface IDeviceProps {
    isOnline: boolean;
    ip: string;
    os: UAParser.IOS;
    browser: UAParser.IBrowser;
    notification?: PushSubscription;
}
export interface IDevice extends Document, IDeviceProps {
    _id: ObjectId;
}

export const deviceSchema = new Schema<IDevice>({
    isOnline: Boolean,
    ip: String,
    os: Object,
    browser: Object,
    notification: Object,
});
