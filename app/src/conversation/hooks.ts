import { useMemo } from "react";
import { useDispatch, useSelector } from "src/store/hooks";
import { Types, type IConversation } from "./types";

export function useActiveConversationId() {
  return useSelector((x) => x.conversation.active);
}

export function useActiveConversation() {
  const [conversations, active] = useSelector((x) => [x.conversation.data, x.conversation.active]);
  const dispatch = useDispatch();
  const activeConversation = useMemo(() => {
    return conversations.find((x) => x._id === active);
  }, [active]);

  function setActive(id: IConversation["_id"]) {
    dispatch({
      type: Types.SET_ACTIVE,
      payload: id,
    });
  }
  return [activeConversation, setActive] as const;
}
