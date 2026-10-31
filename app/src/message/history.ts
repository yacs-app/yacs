import axios from "axios";
import { MessagesSchema } from "@yacs/dto/proto/message";
import { auth } from "src/app/service";
import { once } from "src/helpers/once";
import { store } from "src/store";
import { request } from "src/helpers/request";
import { messageSchemaToMessage } from "src/conversation/schema-converter";
import { conversationActions } from "src/conversation/redux/conversation-slice";
import type { IConversation } from "src/conversation/types";
import * as db from "src/db/message-db";

const LEGACY_PAGE_SIZE = 200;

const pulls = new Map<string, Promise<void>>();

async function pullLegacyMessages(conversation: IConversation) {
  if (await db.isSynced(conversation._id)) {
    return;
  }
  const partnerId = conversation.user?._id ?? "";
  let before: string | undefined;
  for (;;) {
    const [page] = await request.get(`/api/conversations/${conversation._id}/messages`, MessagesSchema, {
      params: { before, limit: LEGACY_PAGE_SIZE },
    });
    const messages = page.data.map(messageSchemaToMessage);
    await db.insertMissingMessages(
      messages.filter((m) => m._id).map((m) => db.toStoredMessage(m, m.isAuthor ? auth.user._id : partnerId)),
    );
    if (messages.length < LEGACY_PAGE_SIZE) {
      break;
    }
    before = messages[messages.length - 1].createdAt.toJSON();
  }
  await axios.post(`/api/conversations/${conversation._id}/messages/synced`);
  await db.markSynced(conversation._id);
}

export function ensureHistory(conversation: IConversation) {
  let pull = pulls.get(conversation._id);
  if (!pull) {
    pull = pullLegacyMessages(conversation);
    pulls.set(conversation._id, pull);
    pull.catch(() => pulls.delete(conversation._id));
  }
  return pull;
}

export async function loadMessages(conversation: IConversation, before?: Date) {
  await ensureHistory(conversation);
  const messages = await db.getMessages(conversation._id, before && new Date(before));
  return messages.map(db.fromStoredMessage);
}

export async function loadUnreads(conversation: IConversation) {
  await ensureHistory(conversation);
  return db.getUnreadIds(conversation._id);
}

export const syncHistory = once(async () => {
  const direct = store.getState().conversation.data.filter((c) => !c.isGroup);
  for (const conversation of direct) {
    try {
      await ensureHistory(conversation);
      const current = store.getState().conversation.data.find((c) => c._id === conversation._id);
      if (!current || current.isFetched || current.isFetching) {
        continue;
      }
      const [latest] = await db.getMessages(conversation._id, undefined, 1);
      const unreads = await db.getUnreadIds(conversation._id);
      store.dispatch(
        conversationActions.update({
          _id: conversation._id,
          messages: latest ? [db.fromStoredMessage(latest)] : [],
          unreads,
        }),
      );
    } catch (err) {
      console.warn("Unable to sync history for conversation", conversation._id, err);
    }
  }
  store.dispatch(conversationActions.sortByActivity());
});
