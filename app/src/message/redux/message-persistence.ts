import { createListenerMiddleware, isAnyOf, type PayloadAction } from "@reduxjs/toolkit";
import type { AppState } from "src/store";
import { auth } from "src/app/app.service";
import { deleteMessages, putMessages, toStoredMessage } from "src/db/message-db";
import { deleteLocalMedia } from "src/db/media-store";
import { removeMessages } from "./message-thunk";
import { type IMessage, MessageStatus } from "../message-types";
import { messageActions } from "./message-slice";

export const messagePersistence = createListenerMiddleware();

function findDirectConversation(state: AppState, conversationId?: string) {
  const conversation = state.conversation.data.find((c) => c._id === conversationId);
  return conversation && !conversation.isGroup ? conversation : undefined;
}

messagePersistence.startListening({
  matcher: isAnyOf(messageActions.add, messageActions.update),
  effect: async (action, api) => {
    const state = api.getState() as AppState;
    const { payload } = action as PayloadAction<Partial<IMessage>>;
    const conversation = findDirectConversation(state, payload.conversationId);
    if (!conversation) {
      return;
    }
    const message = state.message[conversation._id]?.find((m) => m._id === payload._id);
    if (!message || (message.type !== "message" && message.status === MessageStatus.SENDING)) {
      return;
    }
    const userId = message.userId ?? (message.isAuthor ? auth.user._id : conversation.user?._id);
    if (userId) {
      await putMessages([toStoredMessage(message, userId)]);
    }
  },
});

messagePersistence.startListening({
  actionCreator: messageActions.remove,
  effect: async (action, api) => {
    const state = api.getOriginalState() as AppState;
    const { conversationId, messages } = action.payload;
    await deleteLocalMedia(messages);
    if (!findDirectConversation(state, conversationId)) {
      return;
    }
    if (messages.length) {
      await deleteMessages(messages);
    }
  },
});

messagePersistence.startListening({
  actionCreator: removeMessages.fulfilled,
  effect: async (action) => {
    await deleteLocalMedia(action.meta.arg.ids);
  },
});
