import { store } from "../store";
import * as conversationService from "./service";
import { conversationActions } from "./redux/conversation-slice";
import { syncHistory } from "src/message/history";
import { once } from "src/helpers/once";

export const updateConversation = once(async () => {
  const conversations = await conversationService.fetchAll();
  store.dispatch(conversationActions.refreshAll(conversations));
  await syncHistory();
});
