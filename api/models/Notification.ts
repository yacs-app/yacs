import * as config from "../config";
import User, { INotificationSetting } from "./User";
import webPush, { PushSubscription } from "web-push";

webPush.setVapidDetails(
    'mailto:adil.sudo@gmail.com',
    config.webPush.publicKey!,
    config.webPush.privateKey!
);

export default class Notification {
    static defaultSetting: INotificationSetting = {
        message: true,
        accept: true,
        online: false
    }

    constructor(private readonly user: User) {
    }

    get isSubscribed() {
        return Boolean(this.user.attributes.notificationSetting?.subscription);
    }

    get setting(): INotificationSetting {
        if (!this.isSubscribed) {
            return {
                message: false,
                online: false,
                accept: false,
            };
        }
        return this.user.attributes.notificationSetting || Notification.defaultSetting;
    }

    async send(payload: Record<string, any>) {
        const setting = this.user.attributes.notificationSetting;
        if (!setting?.subscription) {
            return null;
        }
        let response: any = null;
        try {
            response = await webPush.sendNotification(setting.subscription, JSON.stringify(payload));
        } catch (err) {
            if (err.name === "WebPushError" && err.statusCode === 410) {
                this.user.attributes.notificationSetting = undefined;
                await this.user.save();
                console.log("Error found, deleting subscription");
            }
        }
        return response;
    }

    async subscribe(subscription: PushSubscription) {
        const setting = this.user.attributes.notificationSetting!;
        this.user.attributes.notificationSetting = { ...Notification.defaultSetting, ...setting, subscription };
        await this.user.attributes.save();
        return this.user.attributes.notificationSetting;
    }

    async updateSetting(data: Partial<INotificationSetting>) {
        const s = this.user.attributes.notificationSetting!;
        this.user.attributes.notificationSetting = {
            ...s,
            ...data,
        };
        await this.user.attributes.save();
        return this.user.attributes.notificationSetting;
    }
}
