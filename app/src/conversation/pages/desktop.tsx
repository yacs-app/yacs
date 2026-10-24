import { ConversationContainer } from "../components/conversation.container";
import { useState } from "react";
import Launcher from "../components/launcher";
import { SearchField } from "../components/search-field";
import { useCreateConversation } from "../conversation-hooks";

export default function ConversationPageDesktop() {
  const [query, setQuery] = useState("");
  const createConversation = useCreateConversation();
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between px-5 pb-3 pt-5">
        <h1 className="m-0 text-2xl font-bold tracking-tight text-ink">Chats</h1>
        <Launcher variant="icon" onNewChat={createConversation} />
      </header>
      <div className="px-4 pb-2">
        <SearchField value={query} onChange={setQuery} />
      </div>
      <div className="min-h-0 flex-1">
        <ConversationContainer query={query} />
      </div>
    </div>
  );
}
