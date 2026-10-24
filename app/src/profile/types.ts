import type { IUser } from "../user/types";

export interface IDiscoverSetting {
  enabled: boolean;
  updatedAt: Date;
}

export interface INotificationSetting {
  message: boolean;
  online: boolean;
  accept: boolean;
}
export interface IDevice {
  _id: string;
  notification: boolean;
}

export interface IProfile extends IUser {
  email?: string;
  isGuest: boolean;
  username?: string;
  notificationSetting?: INotificationSetting;
  isPublic: boolean;
  discover: IDiscoverSetting;
  label?: string[];
}
