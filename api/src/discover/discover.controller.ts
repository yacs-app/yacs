import type { FilterQuery } from "mongoose";
import type { Context } from "../koa";
import User from "../user/User";
import type { IUserProps } from "../user/user.schema";
import { createConnection } from "../conversation/user";
import { getDistance } from "../libs/location";
import moment from "moment";

export async function getUsers(context: Context) {
    const query = new URLSearchParams(context.querystring);
    const authUser = context.state.user;
    const d = query.get("distance");
    const label = query.getAll("label[]");
    if (!authUser.location) {
        context.body = [];
        return;
    }
    const filter: FilterQuery<IUserProps> = {
        "discover.enabled": true,
        "discover.updatedAt": { $gte: moment().subtract(14, "days").toDate() },
    };
    let distance = 1000;
    if (d) {
        distance = parseFloat(d as string) * 1000;
    }
    if (label.length) {
        filter.$and = label.map((l) => ({ label: l }));
    }

    const users: any[] = [];
    for await (const user of User.near(authUser, distance, filter, {
        name: 1,
        isOnline: 1,
        lastSeen: 1,
        photo: 1,
        tmpName: 1,
        location: 1,
    })) {
        users.push({
            ...user.toJSON(),
            location: undefined,
            distance: getDistance(user.location!.coordinates, authUser.location!.coordinates),
        });
    }
    context.body = users;
}

export async function getUser(context: Context) {
    const user = await User.findOne(
        { _id: context.params.user, "discover.enabled": true },
        {
            name: 1,
            tmpName: 1,
            lastSeen: 1,
            isOnline: 1,
            about: 1,
            photo: 1,
            label: 1,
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
