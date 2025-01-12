import { useState } from "react";
import App from "src/layouts/App";
import { withRouter } from "src/router";
import conversationContainer from "../components/conversation.container";

export function ConversationPagePhone() {
  const [query, setQuery] = useState<string>();
  return (
    <App title="YACS" root onSearch={setQuery}>
      {withRouter(conversationContainer, { query })}
    </App>
  );
}
