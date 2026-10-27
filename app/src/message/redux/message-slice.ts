import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { IMessage, IMessageState, MessageStatus } from "../message-types";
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
  messages: Set<string>;
}

const initialState: IMessageState = {};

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
      const { conversationId, messages } = action.payload;
      const loaded = new Set(messages.map((m) => m.key));
      const newest = messages[0] ? new Date(messages[0].createdAt).getTime() : 0;
      const arrived = (state[conversationId] ?? []).filter(
        (m) => !loaded.has(m.key) && new Date(m.createdAt).getTime() >= newest,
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
      const conversation = action.payload.conversationId;
      (state[conversation] ??= []).push(...action.payload.messages);
    },

    prepend(state, action: PayloadAction<MessagesPayload>) {
      const conversation = action.payload.conversationId;
      (state[conversation] ??= []).unshift(...action.payload.messages);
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
        if (message._id && ids.has(message._id)) {
          message.status = status;
        }
      }
    },

    updateByKey(state, action: PayloadAction<AtLeast<IMessage, "key">>) {
      const message = state[action.payload.conversationId!]?.find((x) => x.key === action.payload.key);
      if (message) {
        Object.assign(message, action.payload);
      }
    },

    remove(state, action: PayloadAction<RemoveMessagesPayload>) {
      const { conversationId, messages } = action.payload;
      if (state[conversationId]) {
        state[conversationId] = state[conversationId].filter((x) => !messages.has(x.key));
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
      const { conversationId, id } = action.meta.arg;
      if (state[conversationId]) {
        state[conversationId] = state[conversationId].filter((x) => !id.has(x._id!));
      }
    });
  },
});

export const reducer = messageSlice.reducer;
export const { add } = messageSlice.actions;
export const messageActions = messageSlice.actions;
