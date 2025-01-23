import { createSelector } from "@reduxjs/toolkit";
import type { AppState } from "src/store";

function getConversations(state: AppState) {
  return state.conversation.data;
}
function getActive(state: AppState) {
  return state.conversation.active;
}

export const activeConversationSelector = createSelector([getConversations, getActive], (data, active) =>
  data.find((x) => x._id === active),
);
