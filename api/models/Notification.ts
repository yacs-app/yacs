import * as config from "../config";
import User, {INotificationSetting} from "./User";
import webPush from "web-push"
webPush.setVapidDetails(
  'mailto:adil.sudo@gmail.com',
  config.webPush.publicKey!,
  config.webPush.privateKey!
);

export default class Notification {
	static defaultSetting: INotificationSetting = {
		subscription: null,
		message: true,
		accept: true,
		online: true
	}
	constructor(private readonly user: User) {
	}

	get isSubscribed () {
		return Boolean(this.user.attributes.notificationSetting?.subscription);
	}
	
	get setting(): INotificationSetting {
		if (!this.isSubscribed) {
			return {
				message: false,
				online: false,
				accept: false,
				subscription: null
			}
		}
		return this.user.attributes.notificationSetting || Notification.defaultSetting;
	}
	
	async send(payload: Record<string, any>) {
		const setting = this.user.attributes.notificationSetting;
		if(!setting?.subscription) {
			return null;
		}
		return webPush.sendNotification(setting.subscription, JSON.stringify(payload));
	}
	
	async subscribe(subscription: any) {
		const setting = this.user.attributes.notificationSetting!;
		
		this.user.attributes.notificationSetting = { ...Notification.defaultSetting, ...setting, subscription };
		await this.user.attributes.save();
		return this;
	}
	
	async updateSetting(data: Partial<INotificationSetting>) {
		const s = this.user.attributes.notificationSetting!;
		this.user.attributes.notificationSetting = {
			...s,
			...data,
		};
		await this.user.attributes.save();
		return this;
	}
}