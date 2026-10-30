import { ConversationEvent, MessageEvent } from "@yacs/dto/events";
import { mirrorMessage } from "../envelope/envelope-service";
import User from "../user/User";
import { io } from "../server";
import type { Conversation } from "./conversation-model";
import { Message, MessageStatus } from "../message/message-model";
import { Types } from "mongoose";
import type { IConversation } from "./conversation-schema";
import { createLogger } from "../libs/logger";
import type { IPhoto } from "../user/user-schema";

const logger = createLogger("conversation/service");

export async function acceptConversation(conversation: Conversation, currentUser: User) {
  const message = await conversation.accept(currentUser);
  if (!message) {
    return null;
  }
  const mirrored = mirrorMessage(conversation, message);
  for await (const user of conversation.getUsers(currentUser)) {
    if (mirrored) {
      io.to(user.id).emit(ConversationEvent.UPDATE, { _id: conversation.id, user: toContact(currentUser) });
    } else {
      io.to(user.id).emit(MessageEvent.CREATE, message, currentUser);
    }
    if (!user?.isConnected && user.notification.setting.accept) {
      user.notification.send({
        title: `${user.name}`,
        body: message.text,
        data: {
          uri: `/${conversation.id}`,
        },
      });
    }
  }
  conversation.messages = await conversation.getMessages(currentUser);
  return conversation;
}

interface UserLookupData {
  _id: Types.ObjectId;
  name?: string;
  tmpName?: string;
  isOnline: boolean;
  lastSeen?: Date;
  photo?: IPhoto;
}

interface Contact {
  _id: string;
  name?: string;
  isOnline: boolean;
  lastSeen?: Date;
  photo?: IPhoto;
  avatar?: string;
}

function toContact(user: User): Contact {
  const { photo, lastSeen, isOnline } = user.attributes;
  return { _id: user.id, name: user.name, isOnline, lastSeen, photo, avatar: photo?.thumb };
}

interface UnreadCountData {
  _id: Types.ObjectId;
  unreads: Types.ObjectId[];
}

export async function batchFetchUsers(userIds: string[]): Promise<Map<string, UserLookupData>> {
  if (userIds.length === 0) {
    return new Map();
  }

  const users = await User.model.find({ _id: { $in: userIds } }, "name tmpName isOnline lastSeen photo").lean<UserLookupData[]>();

  const userMap = new Map<string, UserLookupData>();
  users.forEach((user) => userMap.set(user._id.toString(), user));
  return userMap;
}

export async function batchFetchUnreadCounts(
  conversationIds: Types.ObjectId[],
  userId: Types.ObjectId,
): Promise<Map<string, string[]>> {
  if (conversationIds.length === 0) {
    return new Map();
  }

  const unreadCounts = await Message.model.aggregate<UnreadCountData>([
    {
      $match: {
        conversationId: { $in: conversationIds },
        userId: { $ne: userId },
        status: { $lt: MessageStatus.SEEN },
      },
    },
    {
      $group: {
        _id: "$conversationId",
        unreads: { $push: "$_id" },
      },
    },
  ]);

  const unreadMap = new Map<string, string[]>();
  unreadCounts.forEach((item) => {
    unreadMap.set(
      item._id.toString(),
      item.unreads.map((id) => id.toString()),
    );
  });

  return unreadMap;
}

export function buildConversationWithDetails(
  conversation: IConversation,
  user: User,
  userMap: Map<string, UserLookupData>,
  unreadMap: Map<string, string[]>,
): Record<string, any> {
  const out: Record<string, any> = {
    _id: conversation._id.toString(),
    userId: conversation.userId.toString(),
    usersId: conversation.usersId.map((id) => id.toString()),
    name: conversation.name || "",
    code: conversation.code || "",
    isGroup: conversation.isGroup || false,
    isPublic: conversation.isPublic || false,
    option: conversation.option || {},
    messages: conversation.messages?.map((msg) => ({
      _id: msg._id.toString(),
      text: msg.text || "",
      createdAt: msg.createdAt.toISOString(),
    })),
    createdAt: conversation.createdAt.toISOString(),
    updatedAt: conversation.updatedAt.toISOString(),
  };

  // Add optimized user data for non-group conversations
  if (!conversation.isGroup) {
    const recipientId = conversation.usersId.find((id) => id.toString() !== user._id.toString());
    if (recipientId) {
      const userData = userMap.get(recipientId.toString());
      if (userData) {
        // Create user object with proper string conversion
        out.user = {
          _id: userData._id.toString(),
          name: userData.name || userData.tmpName,
          isOnline: userData.isOnline,
          lastSeen: userData.lastSeen?.toISOString(),
          photo: userData.photo,
        };
      }
      logger.debug("Building conversation details for recipient %o", { recipientId, userData });
    }
  }

  // Add optimized unreads data
  out.unreads = unreadMap.get(conversation._id.toString()) || [];

  return out;
}
