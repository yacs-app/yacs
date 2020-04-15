import { Context } from "../koa";
import { io } from "../server";

export const profile = (ctx: Context) => {
	ctx.body = ctx.user;
}

export const update = async (ctx: Context) => {
	await ctx.state.user.update({name: ctx.request.body.name});
	const connections = await ctx.state.user.getConnectionsId();
	for (const userId of connections) {
		io.to(userId).emit("update user", {_id: ctx.state.user.id, name: ctx.request.body.name});
	}
	
	ctx.body = {
		message: "Updated successfully"
	}
}

export const subscribeNotification = async (ctx: Context) => {
	await ctx.state.user.notification.subscribe(ctx.request.body.subscription);
	ctx.body = {
		status: "ok",
		message: "Subscribed",
		subscription: ctx.request.body.subscription
	}
}

export const updateNotificationSetting = async(ctx: Context) => {
	await ctx.state.user.notification.updateSetting(ctx.request.body);
	ctx.body = {
		status: "ok",
		message: "notification updated"
	}
}
