import { createAsyncThunk } from "@reduxjs/toolkit";
import * as conversationService from "../conversation-service";

export const fetchConversationThunk = createAsyncThunk("conversation/async-fetch", (conversationId: string) => {
  return conversationService.fetch(conversationId);
});
