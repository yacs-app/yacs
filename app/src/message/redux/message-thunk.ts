import axios from "axios";
import { createAsyncThunk } from "@reduxjs/toolkit";

interface RemoveMessageProps {
  conversationId: string;
  id: Set<string>;
}
export const removeMessages = createAsyncThunk("message/remove-async", async ({ conversationId, id }: RemoveMessageProps) => {
  await axios.post(`/api/conversations/${conversationId}/messages/remove`, [...id]);
});
