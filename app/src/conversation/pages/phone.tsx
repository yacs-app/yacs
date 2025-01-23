import { useState } from "react";
import App from "src/layouts/App";
import { ConversationContainer } from "../components/conversation.container";

export function ConversationPagePhone() {
  const [query, setQuery] = useState<string>();
  return (
    <App title="YACS" root onSearch={setQuery}>
      <ConversationContainer query={query} />
    </App>
  );
}
