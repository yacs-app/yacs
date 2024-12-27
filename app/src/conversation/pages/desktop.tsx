import { withRouter } from "src/router";
import ConversationContainer from "../components/conversation.container";
import { useState } from "react";
import { TextField } from "@yacs/ui";

export function ConversationPageDesktop() {
  const [query, setQuery] = useState("");
  return (
    <div>
      <div>
        ...search bar
        <TextField value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div>{withRouter(ConversationContainer, { query })}</div>
    </div>
  );
}
