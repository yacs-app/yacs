import type { Context } from "../koa";
import User from "../user/User";
import { Conversation, type ConversationChanges } from "./conversation-model";
import { Message } from "../message/message-model";
import { io } from "../server";
import { MessageSchema, MessagesSchema } from "@yacs/dto/proto/message";
import { UsersSchema } from "@yacs/dto/proto/user";
import { userInit } from "../user/user-wire";
import { respond } from "../libs/proto";
import { conversationInit, messageInit, toConversationInit, toMessageInit } from "./conversation-wire";
import { ConversationsSchema, ConversationSchema } from "@yacs/dto/proto/conversation";
import { toArray } from "src/libs/iterator";
import { ConversationEvent, MessageEvent } from "@yacs/dto/events";
import { toPlainObject } from "src/libs/object";
import {
  acceptConversation,
  batchFetchUsers,
  batchFetchUnreadCounts,
  buildConversationWithDetails,
} from "./conversation-service";
import { random } from "@yacs/utils/random";
import { isValidObjectId, Types } from "mongoose";
import type { IConversation } from "./conversation-schema";
import { limits } from "@yacs/dto/limits";

interface ConversationUpdateBody {
  name?: unknown;
  code?: unknown;
  isPublic?: unknown;
}

interface ConversationReferences {
  userIds: Set<string>;
  conversationIds: Types.ObjectId[];
}

export async function index(ctx: Context): Promise<void> {
  const user = ctx.state.user;
  const queries: Record<string, any> = {
    usersId: ctx.state.user._id,
  };
  if (ctx.query.after) {
    queries.updatedAt = { $gt: new Date(ctx.query.after as string) };
  }

  const conversations = await Conversation.findLean<IConversation>(queries, undefined, { sort: "-updatedAt" });

  // Extract user IDs and conversation IDs for batch operations
  const { userIds, conversationIds } = extractBatchOperationIds(conversations, user);

  // Perform batch operations in parallel
  const [userMap, unreadMap] = await Promise.all([
    batchFetchUsers(Array.from(userIds)),
    batchFetchUnreadCounts(conversationIds, user._id),
  ]);

  // Build the response data with proper typing
  const data = conversations.map((conversation) => buildConversationWithDetails(conversation, user, userMap, unreadMap));

  respond(ctx, ConversationsSchema, { data: toPlainObject(data).map(conversationInit) });
}

function extractBatchOperationIds(conversations: IConversation[], user: User): ConversationReferences {
  const userIds = new Set<string>();
  const conversationIds: Types.ObjectId[] = [];

  conversations.forEach((conversation) => {
    conversationIds.push(conversation._id);
    if (!conversation.isGroup) {
      const recipientId = conversation.usersId.find((id) => id.toString() !== user._id.toString());
      if (recipientId) {
        userIds.add(recipientId.toString());
      }
    }
  });

  return { userIds, conversationIds };
}

export async function create(ctx: Context) {
  const conversation = await Conversation.create({
    ...ctx.request.body,
    userId: ctx.state.user._id,
    usersId: [ctx.state.user._id],
    code: await random.uniqId((code) => Conversation.exists({ code })),
  });
  conversation.messages = [];
  respond(ctx, ConversationSchema, toConversationInit(conversation));
}

export async function find(ctx: Context): Promise<void> {
  const currentUser = ctx.state.user;
  const conversation = await Conversation.findById(ctx.params.conversation, "-unreads");
  if (!conversation) {
    ctx.throw(422, "Chat link is expired, deleted or not valid.");
  }
  await conversation.withMessages(ctx.state.user);
  if (conversation.isGroup) {
    const exists = conversation.attributes.usersId.find((id) => id.toString() === currentUser.id);
    if (!conversation.isPublic && !exists) {
      ctx.throw(422, "Chat link is expired, deleted or not valid.");
    }
    if (!exists) {
      conversation.attributes.usersId.push(currentUser._id);
      await conversation.attributes.save();
      const info = await Message.create({
        conversationId: conversation._id,
        userId: currentUser._id,
        text: `${currentUser.name} has joined`,
        type: "info",
      });
      for await (const user of conversation.getUsers()) {
        io.to(user.id).emit(MessageEvent.CREATE, info);
      }
    }
    respond(ctx, ConversationSchema, conversationInit(toPlainObject(conversation)));
    return;
  }
  const user = await conversation.getUser(ctx.state.user);
  conversation.user = user?.payload();
  respond(ctx, ConversationSchema, conversationInit(toPlainObject(conversation)));
}

export async function messages(ctx: Context): Promise<void> {
  const conversation = await Conversation.findOne({
    usersId: ctx.state.user._id,
    _id: ctx.params.conversation,
  });
  if (!conversation) {
    ctx.throw(422, "Invalid conversation");
  }
  const queries: Record<string, any> = {};
  if (ctx.query.before) {
    queries.createdAt = { $lt: ctx.query.before };
  }
  if (ctx.query.after) {
    queries.createdAt = { $gt: ctx.query.after };
  }
  const limit = Math.min(Number(ctx.query.limit) || 20, 200);
  respond(ctx, MessagesSchema, {
    data: toPlainObject(await conversation.getMessages(ctx.state.user, queries, limit)).map(messageInit),
  });
}

export async function remove(ctx: Context): Promise<void> {
  const currentUser = ctx.state.user;
  const conversation = await Conversation.findOne({
    usersId: currentUser._id,
    _id: ctx.params.conversation,
  });
  if (!conversation) {
    return ctx.throw(422);
  }
  if (conversation.attributes.isGroup) {
    ctx.body = await handleLeaveGroup(currentUser, conversation);
    return;
  }
  const user = await conversation.getUser(ctx.state.user);
  await conversation.remove(ctx.state.user);
  if (user) {
    io.to(user.id).emit(ConversationEvent.DELETE, { _id: conversation.id });
  }
  ctx.body = {
    status: "ok",
    message: "Conversation has been removed successfully",
  };
}

async function handleLeaveGroup(currentUser: User, conversation: Conversation) {
  await conversation.attributes.updateOne({
    $pull: { usersId: currentUser._id },
  });
  if (conversation.attributes.userId.toString() === currentUser.id) {
    conversation.attributes.userId = conversation.attributes.usersId[0];
    await conversation.attributes.save();
  }
  return {
    status: "ok",
  };
}

export async function silent(ctx: Context): Promise<void> {
  const conversation = await Conversation.findById(ctx.params.conversation);
  if (!conversation) {
    return ctx.throw(422);
  }
  await conversation.silent(ctx.state.user);
  ctx.body = {
    status: "ok",
    message: "Conversation has been put on silent",
  };
}

export async function accept(ctx: Context): Promise<void> {
  const code = ctx.request.body.code;
  if (!code) {
    return ctx.throw(422, "Invitation code is required");
  }
  if (code.toLowerCase() === "help") {
    try {
      respond(ctx, ConversationSchema, toConversationInit(await acceptHelp(ctx.state.user)));
      return;
    } catch (err) {
      return ctx.throw(422, err instanceof Error ? err.message : String(err));
    }
  }
  const conversation = await Conversation.findByCode(ctx.request.body.code);
  if (!conversation) {
    return ctx.throw(422, "Invitation code is not valid or expired");
  }
  const currentUser = ctx.state.user;
  await conversation.withMessages(currentUser);
  const user = await conversation.getUser(currentUser);
  if (!user) {
    ctx.throw(422, "Your friend/stranger has been deactivated, Invitation can't be accepted");
  }
  conversation.user = user;
  const accepted = await acceptConversation(conversation, currentUser);
  if (!accepted) {
    return ctx.throw(422, "Invitation code is not valid or expired");
  }
  respond(ctx, ConversationSchema, toConversationInit(accepted));
}

async function acceptHelp(user: User) {
  const admin = await User.findOne({ username: "admin" });
  if (!admin) {
    throw new Error("We are not available at this moment, please try later.");
  }
  const active = await Conversation.exists({
    $and: [{ usersId: admin._id }, { usersId: user._id }],
  });
  if (active) {
    throw new Error("It seems you already have active with the developer.");
  }

  const conversation = await Conversation.create({
    userId: user._id,
    usersId: [user._id],
  });

  const message = await conversation.accept(admin);
  if (!message) {
    throw new Error("It seems you already have active with the developer.");
  }
  conversation.messages = [new Message(message)];
  io.to(admin.id).emit(ConversationEvent.CREATE, { ...conversation.toJSON(), user });
  conversation.user = admin;
  return conversation;
}

export async function update(ctx: Context): Promise<void> {
  const currentUser = ctx.state.user;
  const conversation = await Conversation.findOne({
    usersId: ctx.state.user._id,
    _id: ctx.params.conversation,
  });
  if (!conversation) {
    return ctx.throw(422, "Conversation is not valid");
  }
  const body: ConversationUpdateBody = ctx.request.body ?? {};
  const isOwner = String(conversation.attributes.userId) === currentUser.id;
  const changes: ConversationChanges = {};
  if (typeof body.name === "string" && conversation.isGroup) {
    changes.name = body.name.trim().slice(0, limits.groupNameLength);
  }
  if (typeof body.isPublic === "boolean") {
    if (!isOwner || !conversation.isGroup) {
      return ctx.throw(403, "Only the group owner can change visibility");
    }
    changes.isPublic = body.isPublic;
  }
  if (typeof body.code === "string") {
    if (!isOwner) {
      return ctx.throw(403, "Only the owner can change the invitation code");
    }
    const code = body.code.trim();
    if (!code || (await Conversation.exists({ code, _id: { $ne: conversation._id } }))) {
      return ctx.throw(422, "This code can't assign, please choose another");
    }
    changes.code = code;
  }
  const oldName = conversation.attributes.name;
  await conversation.update(changes);
  if (changes.name && oldName !== changes.name) {
    const info = await Message.create({
      conversationId: conversation._id,
      userId: currentUser._id,
      type: "info",
      text: `${currentUser.name} has changed group name from ${oldName} to ${changes.name}`,
    });
    for await (const user of conversation.getUsers(currentUser)) {
      io.to(user.id).emit(ConversationEvent.UPDATE, {
        _id: conversation.id,
        name: changes.name,
      });
      io.to(user.id).emit(MessageEvent.CREATE, info);
    }
  }
  respond(ctx, ConversationSchema, toConversationInit(conversation));
}

export async function connect(ctx: Context) {
  const user = await User.findOne({
    isPublic: true,
    _id: { $ne: ctx.state.user._id },
    username: ctx.request.body.username,
  });
  if (!user) {
    ctx.throw(422, "Username is not valid");
  }
  const conversation = await Conversation.findOne({
    _id: ctx.params.conversation,
    usersId: ctx.state.user._id,
  });
  if (!conversation) {
    ctx.throw(422, "Invalid conversation");
  }
  const message = await conversation.accept(user);
  if (!message) {
    return ctx.throw(422, "User is already in this conversation");
  }
  conversation.messages = [new Message(message)];
  conversation.user = ctx.state.user;
  io.to(user.id).emit(ConversationEvent.CREATE, conversation);
  if (!user.isConnected && user.notification.setting.accept) {
    user.notification.send({
      title: `${ctx.state.user.name}`,
      body: `Hi, I have accepted your request`,
      data: {
        uri: `/${conversation.id}`,
      },
    });
  }
  conversation.user = user;
  respond(ctx, ConversationSchema, toConversationInit(conversation));
}

export async function users(ctx: Context) {
  const currentUser = ctx.state.user;
  const conversation = await Conversation.findOne({
    _id: ctx.params.conversation,
    usersId: currentUser._id,
  });

  if (!conversation) {
    ctx.throw(422, "Invalid conversation");
  }
  const members = await toArray(conversation.getUsers(undefined, undefined, "name tmpName"));
  respond(ctx, UsersSchema, { data: members.map((member) => userInit(member.attributes)) });
}

export async function addUsers(ctx: Context) {
  const currentUser = ctx.state.user;
  const conversation = await Conversation.findOne({
    _id: ctx.params.conversation,
    usersId: currentUser._id,
  });
  if (!conversation?.isGroup) {
    return ctx.throw(422, "invalid conversation");
  }
  const memberIds = new Set(conversation.attributes.usersId.map(String));
  const newIds = (Array.isArray(ctx.request.body) ? ctx.request.body : []).filter(
    (id: unknown): id is string => typeof id === "string" && isValidObjectId(id) && !memberIds.has(id),
  );
  const existingUsers = conversation.getUsers(currentUser);
  const allMessages = await conversation.getMessages();
  const creating: Promise<Message>[] = [];
  for await (const user of User.find({ _id: { $in: newIds } }, "name tmpName")) {
    conversation.attributes.usersId.push(user._id);
    creating.push(
      Message.create({
        userId: currentUser._id,
        conversationId: conversation._id,
        type: "info",
        text: `${currentUser.name} added ${user.name}`,
      }),
    );
  }
  const addingInfo = await Promise.all(creating);
  await conversation.attributes.save();
  conversation.messages = [...addingInfo, ...allMessages];
  conversation.attributes.usersId.forEach((userId) => {
    io.to(String(userId)).emit(ConversationEvent.CREATE, conversation);
  });
  for await (const existingUser of existingUsers) {
    addingInfo.forEach((message) => {
      io.to(existingUser.id).emit(MessageEvent.CREATE, message);
    });
  }
  respond(ctx, MessagesSchema, { data: addingInfo.map(toMessageInit) });
}

export async function removeUser(ctx: Context) {
  const currentUser = ctx.state.user;
  const user = await User.findById(ctx.params.user);
  if (!user) {
    ctx.throw(422, "Invalid user");
  }
  const conversation = await Conversation.findById(ctx.params.conversation);
  if (!conversation || conversation.attributes.userId.toString() !== currentUser.id) {
    ctx.throw(422, "Invalid conversation");
  }
  await conversation.attributes.updateOne({
    $pull: { usersId: ctx.params.user },
  });

  const info = await Message.create({
    conversationId: conversation._id,
    type: "info",
    userId: currentUser._id,
    text: `${currentUser.name} removed ${user.name}`,
  });

  const allUsers = conversation.getUsers(currentUser, {}, "_id");
  for await (const member of allUsers) {
    io.to(member.id).emit(MessageEvent.CREATE, info);
  }
  respond(ctx, MessageSchema, toMessageInit(info));
}
