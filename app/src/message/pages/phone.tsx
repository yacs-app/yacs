import { forwardRef } from "react";
import { Chat, Heading } from "../components/chat";
import { useMessageSelection } from "../message-hooks";
import { NO_MESSAGES } from "../redux/message-slice";
import { ChatNotFound } from "../components/chat-not-found";
import { App } from "../../layouts/app";

import { useSelector } from "src/store/hooks";
import { useParams } from "react-router";
import type { ConversationParams } from "src/route-params";

export const ChatPagePhone = forwardRef<HTMLElement>(function ChatPagePhone({}, ref) {
  const params = useParams<ConversationParams>();

  const conversation = useSelector((state) => state.conversation.data.find((x) => x._id === params.conversation));

  const messages = useSelector((state) => (conversation && state.message[conversation._id]) || NO_MESSAGES);

  const { selected, toggle, clear, selectAll } = useMessageSelection(messages);

  if (!conversation) {
    return (
      <App ref={ref}>
        <ChatNotFound />
      </App>
    );
  }

  return (
    <App
      ref={ref}
      action={selected.size ? false : undefined}
      header={<Heading onClearSelection={clear} conversation={conversation} onSelectAll={selectAll} selected={selected} />}
    >
      <Chat selected={selected} onSelect={toggle} conversation={conversation} />
    </App>
  );
});
