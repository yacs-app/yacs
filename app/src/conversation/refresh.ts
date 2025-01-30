import { store } from "../store";
import { type IConversation } from "./types";
import * as conversationService from "./conversation-service";
import * as messageService from "../message/message.service";
import { conversationActions } from "./redux/conversation-slice";
import { messageActions } from "src/message/redux/message-slice";

export async function updateConversation() {
  const { conversation } = store.getState();
  const lastConversation = conversation.data?.[0];
  if (!lastConversation) {
    return;
  }
  const after = getDateJson(lastConversation.updatedAt);
  const conversations = await conversationService.fetchAll({ after });
  if (conversations.length === 0) {
    return;
  }
  store.dispatch(conversationActions.prepend(conversations));
}

export async function updateMessages(conversation: IConversation) {
  if (conversation.messages.length === 0) {
    return;
  }
  const lastMessage = conversation.messages[0];
  const after = getDateJson(lastMessage.createdAt);
  const data = await messageService.fetchAll(conversation._id, { after });
  if (!data.length) {
    return;
  }
  store.dispatch(
    messageActions.prepend({
      conversationId: conversation._id,
      messages: data.map((message) => ({ ...message, key: message._id! })),
    }),
  );

  store.dispatch(
    conversationActions.update({
      _id: conversation._id,
      messages: [data[data.length - 1]],
      unreads: data.map((x) => x._id!),
    }),
  );
}

function getDateJson(date: Date | string) {
  if (typeof date === "string") {
    return date;
  }
  return date.toJSON();
}
