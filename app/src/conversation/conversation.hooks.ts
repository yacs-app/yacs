import { useState } from "react";
import { useDispatch } from "../store/hooks";
import { acceptCode, connect as connectUser } from "./conversation.service";
import { conversationActions } from "./redux/conversation-slice";

export function useConversation() {
  function update() {}
  return { update };
}

export function useAcceptCode() {
  const dispatch = useDispatch();
  const [isLoading, setLoading] = useState(false);
  async function accept(code: string) {
    setLoading(true);
    const conversation = await acceptCode(code);
    dispatch(conversationActions.add(conversation));
    setLoading(false);
    return conversation;
  }
  return [accept, isLoading] as const;
}

export function useConnect() {
  const dispatch = useDispatch();
  const [isLoading, setLoading] = useState(false);
  async function connect(user: string) {
    setLoading(true);
    const conversation = await connectUser(user).finally(() => {
      setLoading(false);
    });
    dispatch(conversationActions.addOrUpdate(conversation));
    return conversation;
  }
  return [connect, isLoading] as const;
}
