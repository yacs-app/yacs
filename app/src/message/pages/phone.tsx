import { forwardRef } from "react";
import { Chat, Heading } from "../components/chat";
import { ChatNotFound } from "../components/chat-not-found";
import { App } from "../../layouts/app";

import { useSelector } from "src/store/hooks";
import { selectHasSelection } from "../redux/selection-slice";
import { useParams } from "react-router";
import type { ConversationParams } from "src/route-params";

export const ChatPagePhone = forwardRef<HTMLElement>(function ChatPagePhone({}, ref) {
  const params = useParams<ConversationParams>();

  const conversation = useSelector((state) => state.conversation.data.find((x) => x._id === params.conversation));
  const hasSelection = useSelector(selectHasSelection);

  if (!conversation) {
    return (
      <App ref={ref}>
        <ChatNotFound />
      </App>
    );
  }

  return (
    <App ref={ref} action={hasSelection ? false : undefined} header={<Heading conversation={conversation} />}>
      <Chat conversation={conversation} />
    </App>
  );
});
