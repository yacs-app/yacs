import { createListenerMiddleware, isAnyOf, type PayloadAction } from "@reduxjs/toolkit";
import type { AppState } from "src/store";
import { auth } from "src/app/app.service";
import { deleteMessages, putMessages, toStoredMessage } from "src/db/message-db";
import type { IMessage } from "../message-types";
import { messageActions } from "./message-slice";

export const messagePersistence = createListenerMiddleware();

function findDirectConversation(state: AppState, conversationId?: string) {
  const conversation = state.conversation.data.find((c) => c._id === conversationId);
  return conversation && !conversation.isGroup ? conversation : undefined;
}

messagePersistence.startListening({
  matcher: isAnyOf(messageActions.add, messageActions.update, messageActions.updateByKey),
  effect: async (action, api) => {
    const state = api.getState() as AppState;
    const { payload } = action as PayloadAction<Partial<IMessage>>;
    const conversation = findDirectConversation(state, payload.conversationId);
    if (!conversation) {
      return;
    }
    const message = state.message[conversation._id]?.find((m) => (payload.key ? m.key === payload.key : m._id === payload._id));
    if (!message?._id) {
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
    if (!findDirectConversation(state, conversationId)) {
      return;
    }
    const ids = (state.message[conversationId] ?? []).filter((m) => m._id && messages.has(m.key)).map((m) => m._id!);
    if (ids.length) {
      await deleteMessages(ids);
    }
  },
});
