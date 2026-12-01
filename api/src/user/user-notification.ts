import { vapidKeys } from "../libs/keys";
import { app } from "../config";
import type { IDevice, INotificationSetting } from "./User";
import type User from "./User";
import webPush, { type PushSubscription, type SendResult } from "web-push";

webPush.setVapidDetails("mailto:adil.sudo@gmail.com", vapidKeys.publicKey, vapidKeys.privateKey);

interface PushPayload {
  title: string;
  body?: string;
  data?: { kind?: string; uri?: string; messageId?: string; outcome?: string };
}

/**
 * Adds the declarative Web Push fields (Safari 18.4+): the browser can show the
 * notification itself, even when the service worker isn't running. Browsers
 * without it ignore the extra fields and our service worker (app/sw.ts) shows
 * the notification from `title`/`data` as before; tags match its tags.
 *
 * Incoming calls stay imperative: the service worker deliberately shows nothing
 * when the app is on screen, and Safari would show the declarative fallback then.
 */
function toPushMessage(payload: PushPayload) {
  const { data } = payload;
  if (!app.url || data?.kind === "call") {
    return payload;
  }
  const tag = data?.kind === "call-end" ? `call-${data.messageId}` : data?.uri ? `chat:${data.uri}` : undefined;
  return {
    ...payload,
    web_push: 8030,
    notification: {
      title: payload.title,
      // Like the service worker, don't put message text on the lock screen.
      navigate: new URL(data?.uri ?? "/", app.url).href,
      tag,
      silent: data?.kind === "call-end" && data.outcome !== "missed",
    },
  };
}

export default class Notification {
  static defaultSetting: INotificationSetting = {
    message: true,
    accept: true,
    online: false,
  };

  constructor(private readonly user: User) {}

  get isSubscribed() {
    return this.user.devices.some((device) => Boolean(device));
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

  async send(payload: PushPayload, myDevice?: IDevice): Promise<SendResult[]> {
    const devices = myDevice ? [myDevice] : this.user.devices;
    const responses: SendResult[] = [];
    for (const device of devices) {
      if (!device.notification) {
        continue;
      }
      try {
        const response = await webPush.sendNotification(device.notification, JSON.stringify(toPushMessage(payload)));
        responses.push(response);
      } catch (err: any) {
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
    await this.user.save();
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
