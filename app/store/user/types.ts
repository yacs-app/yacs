export interface INotificationSetting {
    subscription?: PushSubscription;
    message: boolean;
    online: boolean;
    accept: boolean;
}
export interface IUser {
    _id: string;
    name: string;
    hasPassword: boolean;
    isOnline: boolean;
    lastSeen: Date;
    username: string;
    notificationSetting?: INotificationSetting;
    isPublic: boolean;
};
