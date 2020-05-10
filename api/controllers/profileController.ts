import { Context } from "../koa";
import { io } from "../server";

export const profile = (ctx: Context) => {
	ctx.body = ctx.user;
}

export const update = async (ctx: Context) => {
	try {
		await ctx.state.user.update(ctx.request.body);
	} catch(err) {
		ctx.throw(422, err.message);
		return;
	}
	if (ctx.request.body.name) {
		const connections = await ctx.state.user.getConnectionsId();
		for (const userId of connections) {
			io.to(userId).emit("update user", {_id: ctx.state.user.id, name: ctx.request.body.name});
		}
	}
	ctx.body = {
		message: "Updated successfully"
	};
}

export const subscribeNotification = async (ctx: Context) => {
	ctx.body = await ctx.state.user.notification.subscribe(ctx.request.body.subscription);
}

export const updateNotificationSetting = async(ctx: Context) => {
	await ctx.state.user.notification.updateSetting(ctx.request.body);
	return ctx.body = {
		status: "ok",
		message: "Notification updated"
	}
}


export const destroy = async (ctx: Context) => {
	await ctx.state.user.destroy();
	ctx.body = {
		status: "ok",
		message: "Account has been deleted successfully"
	};
}
