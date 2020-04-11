import { Context } from "koa";

export const profile = (ctx: Context) => {
	ctx.body = ctx.user;
}

export const subscribeNotification = async (ctx: Context) => {
	await ctx.user.notification.subscribe(ctx.body.subscription);
	ctx.body = {
		status: "ok",
		message: "Subscribed"
	}
}

export const updateNotificationSetting = async(ctx: Context) => {
	ctx.body = {
		status: "ok",
		message: "notification updated"
	}
}
