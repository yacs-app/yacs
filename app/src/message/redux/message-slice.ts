import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { IMessage, IMessageState } from "../message-types";
import { fetchConversationThunk } from "src/conversation/redux/thunk";
import type { IConversation } from "src/conversation/types";
import { removeMessages } from "./message-thunk";

interface MessagesPayload {
  conversationId: string;
  messages: IMessage[];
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
      state[action.payload._id] = action.payload.messages;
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
