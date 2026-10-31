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
    const q = query?.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => {
      return (conv.user?.name ?? "").toLowerCase().includes(q) || (conv.name ?? "").toLowerCase().includes(q);
    });
  }, [conversations, query]);

  return <Conversation length={conversations.length} onAdd={createConversation} conversations={filteredConversations} />;
}
