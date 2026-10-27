import { Chat, Heading } from "../components/chat";
import { useMessageSelection } from "../message-hooks";
import { ChatNotFound } from "../components/chat-not-found";
import { NO_MESSAGES } from "../redux/message-slice";

import { useSelector } from "src/store/hooks";
import { useParams } from "react-router";
import type { ConversationParams } from "src/route-params";

export function ChatPageDesktop() {
  const params = useParams<ConversationParams>();

  const conversation = useSelector((state) => state.conversation.data.find((x) => x._id === params.conversation));

  const messages = useSelector((state) => (conversation && state.message[conversation._id]) || NO_MESSAGES);

  const { selected, toggle, clear, selectAll } = useMessageSelection(messages);

  if (!conversation) {
    return <ChatNotFound />;
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-16 flex-none items-center border-b border-line bg-surface px-3">
        <div className="min-w-0 flex-1">
          <Heading onClearSelection={clear} conversation={conversation} onSelectAll={selectAll} selected={selected} />
        </div>
      </header>
      <Chat selected={selected} onSelect={toggle} conversation={conversation} />
    </div>
  );
}
