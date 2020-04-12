import { Context } from "koa";

export const profile = (ctx: Context) => {
	ctx.body = ctx.user;
}

export const update = async (ctx: any) => {
	console.log(ctx.request.body);
	await ctx.state.user.update({name: ctx.request.body.name});
	ctx.body = {
		message: "Updated successfully"
	}
}

export const subscribeNotification = async (ctx: Context) => {
	await ctx.state.user.notification.subscribe(ctx.body.subscription);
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
