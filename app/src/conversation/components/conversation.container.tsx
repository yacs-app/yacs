import { useMemo } from "react";
import { ConversationList as Conversation } from "./conversation";
import { useSelector } from "src/store/hooks";
import { useCreateConversation } from "../conversation-hooks";

interface IProps {
  query?: string;
}

export function ConversationContainer({ query }: IProps) {
  const conversations = useSelector((state) => state.conversation.data);
  const createConversation = useCreateConversation();

  const filteredConversations = useMemo(() => {
    if (!query) return conversations;
    const q = new RegExp(`${query}`, "i");
    return conversations.filter((conv) => {
      return q.test(conv.user?.name ?? "") || q.test(conv.name || "");
    });
  }, [conversations, query]);

  return <Conversation length={conversations.length} onAdd={createConversation} conversations={filteredConversations} />;
}
