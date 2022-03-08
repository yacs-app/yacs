import { Schema, Document } from "mongoose";
import { PushSubscription } from "web-push";

interface IDeviceProps {
    isOnline: boolean;
    ip: string;
    os: IUAParser.IOS;
    browser: IUAParser.IBrowser;
    notification?: PushSubscription;
}
export interface IDevice extends Document, IDeviceProps {}

export const deviceSchema = new Schema<IDevice>({
    isOnline: Boolean,
    ip: String,
    os: Object,
    browser: Object,
    notification: Object
});
