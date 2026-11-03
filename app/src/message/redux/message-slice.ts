import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { IMessage, IMessageState, MessageStatus } from "../types";
import { fetchConversationThunk } from "src/conversation/redux/thunk";
import type { IConversation } from "src/conversation/types";
import { removeMessages } from "./message-thunk";

interface MessagesPayload {
  conversationId: string;
  messages: IMessage[];
}

interface MessageStatusPayload {
  conversationId: string;
  ids: string[];
  status: MessageStatus;
}

interface TrimMessagesPayload {
  conversationId: string;
  keep: number;
}

interface RemoveMessagesPayload {
  conversationId: string;
  messages: string[];
}

const initialState: IMessageState = {};

interface MessageRef {
  _id: string;
}

function unseen(existing: MessageRef[], incoming: IMessage[]) {
  const known = new Set(existing.map((message) => message._id));
  return incoming.filter((message) => !known.has(message._id));
}

export const NO_MESSAGES: IMessage[] = [];
export const messageSlice = createSlice({
  initialState,
  name: "message",
  reducers: {
    add(state, action: PayloadAction<IMessage>) {
      const { conversationId } = action.payload;
      if (!state[conversationId]) {
        state[conversationId] = [];
      }
      state[conversationId].unshift(action.payload);
    },

    load(state, action: PayloadAction<MessagesPayload>) {
      const { conversationId } = action.payload;
      const { messages } = action.payload;
      const loaded = new Set(messages.map((message) => message._id));
      const newest = messages[0] ? new Date(messages[0].createdAt).getTime() : 0;
      const arrived = (state[conversationId] ?? []).filter(
        (m) => !loaded.has(m._id) && new Date(m.createdAt).getTime() >= newest,
      );
      state[conversationId] = [...arrived, ...messages];
    },

    trim(state, action: PayloadAction<TrimMessagesPayload>) {
      const { conversationId, keep } = action.payload;
      const messages = state[conversationId];
      if (messages && messages.length > keep) {
        state[conversationId] = messages.slice(0, keep);
      }
    },

    append(state, action: PayloadAction<MessagesPayload>) {
      const messages = (state[action.payload.conversationId] ??= []);
      messages.push(...unseen(messages, action.payload.messages));
    },

    prepend(state, action: PayloadAction<MessagesPayload>) {
      const messages = (state[action.payload.conversationId] ??= []);
      messages.unshift(...unseen(messages, action.payload.messages));
    },

    update(state, action: PayloadAction<AtLeast<IMessage, "_id" | "conversationId">>) {
      const message = state[action.payload.conversationId]?.find((x) => {
        return x._id === action.payload._id;
      });
      if (message) {
        Object.assign(message, action.payload);
      }
    },

    setStatus(state, action: PayloadAction<MessageStatusPayload>) {
      const { conversationId, status } = action.payload;
      const ids = new Set(action.payload.ids);
      for (const message of state[conversationId] ?? []) {
        if (ids.has(message._id) && message.type !== "call") {
          message.status = status;
        }
      }
    },

    remove(state, action: PayloadAction<RemoveMessagesPayload>) {
      const { conversationId } = action.payload;
      const removed = new Set(action.payload.messages);
      if (state[conversationId]) {
        state[conversationId] = state[conversationId].filter((x) => !removed.has(x._id));
      }
    },
  },

  extraReducers(builder) {
    builder.addCase(fetchConversationThunk.fulfilled, (state, action: PayloadAction<IConversation>) => {
      if (action.payload.isGroup) {
        state[action.payload._id] = action.payload.messages;
      }
    });

    builder.addCase(removeMessages.fulfilled, (state, action) => {
      const { conversationId, ids } = action.meta.arg;
      const removed = new Set(ids);
      if (state[conversationId]) {
        state[conversationId] = state[conversationId].filter((x) => !x._id || !removed.has(x._id));
      }
    });
  },
});

export const reducer = messageSlice.reducer;
export const { add } = messageSlice.actions;
export const messageActions = messageSlice.actions;
