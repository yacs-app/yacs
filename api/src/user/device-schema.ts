import { Types, Schema, type HydratedArraySubdocument } from "mongoose";
import type { PushSubscription } from "web-push";

interface IDeviceProps {
  isOnline: boolean;
  ip: string;
  os: UAParser.IOS;
  browser: UAParser.IBrowser;
  notification?: PushSubscription;
  isInstalled: boolean;
}
interface IDeviceVirtuals {
  id: string;
}

export interface IDeviceDoc extends IDeviceProps {
  _id: Types.ObjectId;
}
export type IDevice = HydratedArraySubdocument<IDeviceDoc, IDeviceVirtuals>;

export const deviceSchema = new Schema<IDeviceDoc>({
  isOnline: Boolean,
  ip: String,
  os: Object,
  browser: Object,
  notification: Object,
  isInstalled: Boolean,
});
