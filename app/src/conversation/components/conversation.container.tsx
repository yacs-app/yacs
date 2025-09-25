import { useMemo } from "react";
import { ConversationList as Conversation } from "./conversation";
import { useDispatch, useSelector } from "src/store/hooks";
import { useNavigate } from "react-router";
import { conversationActions } from "../redux/conversation-slice";
import { createConversation } from "../conversation-service";

interface IProps {
  query?: string;
}

export function ConversationContainer({ query }: IProps) {
  const navigate = useNavigate();
  const conversations = useSelector((state) => state.conversation.data);
  const dispatch = useDispatch();

  const filteredConversations = useMemo(() => {
    if (!query) return conversations;
    const q = new RegExp(`${query}`, "i");
    return conversations.filter((conv) => {
      return q.test(conv.user?.name ?? "") || q.test(conv.name || "");
    });
  }, [conversations, query]);

  const handleAddConversation = async () => {
    const conversation = await createConversation({});
    dispatch(conversationActions.add(conversation));
    navigate(`/${conversation._id}`);
  };

  return <Conversation length={conversations.length} onAdd={handleAddConversation} conversations={filteredConversations} />;
}
