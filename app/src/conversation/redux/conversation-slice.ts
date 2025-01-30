import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { conversations } from "src/app/app.service";
import type { IConversation, IConversationState } from "../types";
import { messageActions } from "src/message/redux/message-slice";
import { arrayMoveMutable } from "array-move";
import { fetchConversationThunk } from "./thunk";
import type { IMessage } from "src/message/message.interface";
import { truncate } from "src/helpers/string";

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
      Object.assign(state, action.payload);
    },

    prepend(state, action: PayloadAction<IConversation[]>) {
      state.data = [...action.payload, ...state.data];
    },

    add(state, action: PayloadAction<IConversation>) {
      state.data.unshift(action.payload);
    },

    addOrUpdate(state, action: PayloadAction<AtLeast<IConversation, "_id">>) {
      const conversation = state.data.find((x) => x._id === action.payload._id);
      if (conversation) {
        Object.assign(conversation, action.payload);
      } else {
        state.data.unshift(action.payload as IConversation);
      }
    },

    remove(state, action: PayloadAction<AtLeast<IConversation, "_id">>) {
      state.data = state.data.filter((x) => x._id !== action.payload._id);
    },

    update(state, action: PayloadAction<Partial<IConversation & { index: number }>>) {
      const { payload } = action;
      const { index = state.data.findIndex((x) => x._id === payload._id) } = payload;
      if (index === -1) throw RangeError("Invalid Conversation");
      Object.assign(state.data[index]!, action.payload);
    },

    updateUser(state, action: PayloadAction<Partial<IConversation["user"]>>) {
      state.data.forEach((conversation) => {
        if (conversation.user && conversation.user._id === action.payload!._id) {
          Object.assign(conversation.user!, action.payload);
        }
      });
    },

    addReply(state, action: PayloadAction<IMessage>) {
      const message = action.payload;
      const conversation = state.data.find((x) => x._id === message.conversationId!)!;
      conversation.reply = {
        _id: message._id!,
        text: truncate(message.text, 180),
      };
    },
  },

  extraReducers(builder) {
    builder.addCase(messageActions.add, (state, action) => {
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
        arrayMoveMutable(state.data, index, 0);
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
