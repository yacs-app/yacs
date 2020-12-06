import * as config from "../config";
import User, { IDevice, INotificationSetting } from "./User";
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

    public device?: IDevice;

    constructor(private readonly user: User) {
    }

    get isSubscribed() {
        return Boolean(this.device?.notification);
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

    async send(payload: Record<string, any>, myDevice?: IDevice): Promise<webPush.SendResult[]> {
        if (!this.isSubscribed) {
            return [];
        }
        const devices = myDevice ? [myDevice] : this.user.devices;
        const responses: webPush.SendResult[] = [];
        for (const device of devices) {
            if (!device.notification) {
                continue;
            }
            try {
                const response = await webPush.sendNotification(device.notification, JSON.stringify(payload));
                responses.push(response);
            } catch (err) {
                if (err.name === "WebPushError" && err.statusCode === 410) {
                    device.notification = undefined;
                    await this.user.save();
                }
            }
        }
        return responses;
    }

    async subscribe(device: IDevice, subscription: PushSubscription) {
        const setting = this.user.attributes.notificationSetting!;
        this.user.attributes.notificationSetting = { ...Notification.defaultSetting, ...setting };
        device.notification = subscription;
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
