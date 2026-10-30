import axios from "axios";
import { createAsyncThunk } from "@reduxjs/toolkit";
import type { AppState } from "src/store";
import { removeLocalMessages } from "../message-delivery";

interface RemoveMessageProps {
  conversationId: string;
  ids: string[];
}
export const removeMessages = createAsyncThunk(
  "message/remove-async",
  async ({ conversationId, ids }: RemoveMessageProps, { getState }) => {
    const conversation = (getState() as AppState).conversation.data.find((c) => c._id === conversationId);
    if (!conversation || conversation.isGroup) {
      await axios.post(`/api/conversations/${conversationId}/messages/remove`, ids);
      return;
    }
    const removed = await removeLocalMessages(conversationId, ids);
    const serverIds = removed.filter((m) => m.type !== "message").map((m) => m._id);
    if (serverIds.length) {
      await axios.post(`/api/conversations/${conversationId}/messages/remove`, serverIds);
    }
  },
);
