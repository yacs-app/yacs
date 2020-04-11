import User, {INotificationSetting} from "./User";
import webPush from "web-push"
import Message from "./Message";

export default class Notification {
	constructor(private readonly user: User) {
	}
	
	send(message: Message, user: User) {
		return webPush.sendNotification(this.user.attributes.webPush, JSON.stringify({
			title: message.text
		}))
	}
	
	async subscribe(subs: any) {
		this.user.attributes.webPush = subs;
		await this.user.attributes.save();
		return this;
	}
	
	async setting(data: Partial<INotificationSetting>) {
		this.user.attributes.notificationSetting = {
			...this.user.attributes.notificationSetting,
			...data,
		};
		await this.user.attributes.save();
		return this;
	}
}