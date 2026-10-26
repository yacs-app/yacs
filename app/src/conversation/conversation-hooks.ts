import { useState } from "react";
import { useNavigate } from "react-router";
import { acceptCode, connect as connectUser, createConversation } from "./conversation-service";
import { useDispatch } from "src/store/hooks";
import { conversationActions } from "./redux/conversation-slice";

export function useCreateConversation() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  return async function create() {
    const conversation = await createConversation({});
    dispatch(conversationActions.add(conversation));
    navigate(`/${conversation._id}`);
  };
}

export function useConversation() {
  function update() {}
  return { update };
}

export function useAcceptCode() {
  const dispatch = useDispatch();
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function accept(code: string) {
    setLoading(true);
    setError(null);
    try {
      const conversation = await acceptCode(code);
      dispatch(conversationActions.add(conversation));
      setLoading(false);
      return conversation;
    } catch (err) {
      if (!(err instanceof Error)) throw err;
      setError(err.message);
      setLoading(false);
    }
    return null;
  }
  return [accept, isLoading, error] as const;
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
