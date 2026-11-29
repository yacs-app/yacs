import type { QueryFilter } from "mongoose";
import type { Context } from "../koa";
import User from "../user/User";
import type { IUserProps } from "../user/user-schema";
import { getDistance } from "../libs/location";
import { subDays } from "date-fns";
import type { MessageInitShape } from "@bufbuild/protobuf";
import { UserSchema, UsersSchema } from "@yacs/dto/proto/user";
import { respond } from "../libs/proto";
import { userInit } from "../user/user-wire";

export async function getUsers(context: Context) {
  const query = new URLSearchParams(context.querystring);
  const authUser = context.state.user;
  const d = query.get("distance");
  const label = query.getAll("label[]");
  if (!authUser.location) {
    respond(context, UsersSchema, { data: [] });
    return;
  }
  const filter: QueryFilter<IUserProps> = {
    "discover.enabled": true,
    "discover.updatedAt": { $gte: subDays(new Date(), 14) },
  };
  let distance = 1000;
  if (d) {
    distance = parseFloat(d as string) * 1000;
  }
  if (label.length) {
    filter.$and = label.map((l) => ({ label: l }));
  }

  const users: MessageInitShape<typeof UserSchema>[] = [];
  for await (const user of User.near(authUser, distance, filter, {
    name: 1,
    isOnline: 1,
    lastSeen: 1,
    photo: 1,
    tmpName: 1,
    location: 1,
  })) {
    users.push(userInit(user.attributes, getDistance(user.location!.coordinates, authUser.location!.coordinates)));
  }
  respond(context, UsersSchema, { data: users });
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
    },
  );
  if (!user) {
    context.throw(404);
  }
  respond(context, UserSchema, userInit(user.attributes));
}
