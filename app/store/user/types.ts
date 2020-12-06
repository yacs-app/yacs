export interface INotificationSetting {
    message: boolean;
    online: boolean;
    accept: boolean;
}
export interface IDevice {
    _id: string;
    notification: boolean;
}
export interface IUser {
    _id: string;
    name: string;
    email?: string;
    authenticated: boolean;
    hasPassword: boolean;
    isOnline: boolean;
    lastSeen: Date;
    username: string;
    notificationSetting?: INotificationSetting;
    isPublic: boolean;
    avatar?: string;
    photo?: { thumb: string; large: string };
}
