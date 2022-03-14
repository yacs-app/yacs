import { Context } from "../../koa";
import User from "../../models/User";
import { createConnection } from "../conversation/user";

export async function getUsers(context: Context) {
    const authUser = context.state.user;
    if (!authUser.location) {
        context.body = [];
        return;
    }
    const users: any[] = [];
    for await (const user of User.near(authUser, 1000, {
        name: 1,
        isOnline: 1,
        photo: 1,
        tmpName: 1,
    })) {
        users.push(user);
    }
    context.body = users;
}

export async function getUser(context: Context) {
    const user = await User.findOne(
        { _id: context.params.user, allowDiscover: true },
        {
            name: 1,
            tmpName: 1,
            lastSeen: 1,
            isOnline: 1,
            about: 1,
            photo: 1,
        }
    );
    if (!user) {
        context.throw(404);
    }
    context.body = user;
}

export async function connect(context: Context) {
    const params = context.params;
    if (!params.user) {
        context.throw(422, "Invalid user");
    }
    const user = await User.findOne({
        allowDiscover: true,
        _id: params.user,
    });
    if (!user) {
        context.throw(422, "Something went wrong. this user doesn't accept any new requests");
    }
    try {
        const conversation = await createConnection(context.state.user, user);
        context.body = { _id: conversation.id };
    } catch (err: any) {
        context.throw(422, err.message);
    }
}
