import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { IMessage, IMessageState } from "../message.interface";
import { fetchConversationThunk } from "src/conversation/redux/thunk";
import type { IConversation } from "src/conversation/types";

const initialState: IMessageState = {};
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

    append(state, action: PayloadAction<{ conversationId: string; messages: IMessage[] }>) {
      const conversation = action.payload.conversationId;
      state[conversation].push(...action.payload.messages);
    },

    update(state, action: PayloadAction<Partial<IMessage>>) {
      const message = state[action.payload.conversationId!].find((x) => x._id === action.payload._id);
      Object.assign(message!, action.payload);
    },
    updateByKey(state, action: PayloadAction<Partial<IMessage>>) {
      const message = state[action.payload.conversationId!].find((x) => x.key === action.payload.key);
      Object.assign(message!, action.payload);
    },

    remove(state, action: PayloadAction<{ conversationId: string; messages: string[] }>) {
      const { conversationId, messages } = action.payload;
      state[conversationId] = state[conversationId].filter((x) => !messages.includes(x.key));
    },
  },
  extraReducers(builder) {
    builder.addCase(fetchConversationThunk.fulfilled, (state, action: PayloadAction<IConversation>) => {
      state[action.payload._id] = action.payload.messages;
    });
  },
});

export const reducer = messageSlice.reducer;
export const { add } = messageSlice.actions;
export const messageActions = messageSlice.actions;
