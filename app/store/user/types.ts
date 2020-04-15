export interface INotificationSetting {
    subscription: any;
    message: boolean;
    online: boolean;
    accept: boolean;
}
export interface IUser {
    _id: string;
    name: string;
    isOnline: boolean;
    lastSeen: Date;
    notificationSetting?: INotificationSetting;
};
