import { useMemo } from "react";
import { useDispatch, useSelector } from "src/store/hooks";
import { type IConversation } from "./types";
import { conversationActions } from "./redux/conversation-slice";

export function useActiveConversationId() {
  return useSelector((x) => x.conversation.active);
}

export function useActiveConversation() {
  const [conversations, active] = useSelector((x) => [x.conversation.data, x.conversation.active]);
  const dispatch = useDispatch();
  const activeConversation = useMemo(() => {
    return conversations.find((x) => x._id === active);
  }, [active, conversations]);

  function setActive(id: IConversation["_id"]) {
    dispatch(conversationActions.set({ active: id }));
  }

  return [activeConversation, setActive] as const;
}
