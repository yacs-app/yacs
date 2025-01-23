import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { conversations } from "src/app/app.service";
import type { IConversation, IConversationState } from "../types";
import { add } from "src/message/redux/slice";
import { arrayMoveImmutable } from "array-move";
import { fetchConversationThunk } from "./thunk";

const initialState: IConversationState = {
  isLoading: true,
  isFetched: false,
  data: conversations,
};

export const conversationSlice = createSlice({
  name: "conversation",
  initialState,
  reducers: {
    set(state, action: PayloadAction<Partial<IConversationState>>) {
      Object.assign(state, action);
    },
    add(state, action: PayloadAction<IConversation>) {
      state.data.unshift(action.payload);
    },
    update(state, action: PayloadAction<Partial<IConversation>>) {
      const conversation = state.data.find((x) => action.payload._id === x._id);
      Object.assign(conversation!, action.payload);
    },
  },
  extraReducers(builder) {
    builder.addCase(add, (state, action) => {
      const isUnread = action.payload.isRead === false;
      const { conversationId } = action.payload;
      const index = state.data.findIndex((x) => x._id === conversationId);
      if (index === -1) {
        return;
      }
      const conversation = state.data[index];
      if (isUnread) {
        conversation.unreads.push(action.payload._id!);
      }
      conversation.messages = [action.payload];
      conversation.typing = false;
      if (index !== 0) {
        state.data = arrayMoveImmutable(state.data, index, 0);
      }
    });

    builder.addCase(fetchConversationThunk.pending, (state, action) => {
      const conversation = state.data.find((x) => x._id === action.meta.arg);
      conversation!.isFetching = true;
    });

    builder.addCase(fetchConversationThunk.fulfilled, (state, action) => {
      const conversation = state.data.find((x) => x._id === action.meta.arg);
      Object.assign(conversation!, { ...action.payload, isFetching: true, isFetched: true });
    });
  },
});

export const { reducer: conversationReducer } = conversationSlice;
export const conversationActions = conversationSlice.actions;
