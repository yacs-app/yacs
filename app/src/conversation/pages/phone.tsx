import { useState } from "react";
import { App } from "src/layouts/app";
import { ConversationContainer } from "../components/conversation.container";
import { SearchField } from "../components/search-field";
import { IconButton } from "src/components/ui";
import { SettingsOutlined as SettingsIcon } from "src/components/icons";
import { useNavigate } from "react-router";
import { useSelector } from "src/store/hooks";
import LogoIcon from "../../assets/logo.svg?react";

export function ConversationPagePhone() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const hasConversations = useSelector((state) => state.conversation.data.length > 0);

  const header = (
    <div className="flex items-center gap-2 pl-2">
      <LogoIcon className="size-7" />
      <span className="text-lg font-bold tracking-tight">Chats</span>
    </div>
  );

  const action = (
    <IconButton onClick={() => navigate("/settings")} edge="start" className="order-last" aria-label="Settings">
      <SettingsIcon />
    </IconButton>
  );

  return (
    <App action={action} header={header}>
      {hasConversations && (
        <div className="px-4 pb-1 pt-3">
          <SearchField value={query} onChange={setQuery} />
        </div>
      )}
      <div className="min-h-0 flex-1">
        <ConversationContainer query={query} />
      </div>
    </App>
  );
}
