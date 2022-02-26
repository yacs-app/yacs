import { Context } from "../../koa";
import User from "../../models/User";

export async function getUsers(context: Context) {
    const authUser = context.state.user;
    if (!authUser.location) {
        context.body = [];
        return;
    }
    const users: any[] = [];
    for await (const user of User.near(authUser.location.coordinates, 0.1)) {
        users.push(user);
    }
    context.body = users;
}
