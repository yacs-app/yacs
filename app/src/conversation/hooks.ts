import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { acceptCode, connect as connectUser, createConversation } from "./service";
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

export function useAcceptCode() {
  const dispatch = useDispatch();
  return useMutation({
    mutationFn: acceptCode,
    onSuccess: (conversation) => {
      dispatch(conversationActions.add(conversation));
    },
  });
}

export function useConnect() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: connectUser,
    onSuccess: (conversation) => {
      dispatch(conversationActions.addOrUpdate(conversation));
      navigate(`/${conversation._id}`);
    },
  });
}
