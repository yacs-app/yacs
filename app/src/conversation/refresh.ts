import { store } from "../store";
import * as conversationService from "./conversation-service";
import { conversationActions } from "./redux/conversation-slice";
import { syncHistory } from "src/message/message-history";

let refreshing: Promise<void> | undefined;

async function refresh() {
  const conversations = await conversationService.fetchAll();
  store.dispatch(conversationActions.refreshAll(conversations));
  await syncHistory();
}

export function updateConversation() {
  refreshing ??= refresh().finally(() => {
    refreshing = undefined;
  });
  return refreshing;
}
