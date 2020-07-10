export interface INotificationSetting {
    subscription?: PushSubscription;
    message: boolean;
    online: boolean;
    accept: boolean;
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
