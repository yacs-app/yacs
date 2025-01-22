import { withRouter } from "src/router";
import ConversationContainer from "../components/conversation.container";
import { useState } from "react";
import { TextField } from "@yacs/ui";
import { flex, padding } from "src/styles/css";

export function ConversationPageDesktop() {
  const [query, setQuery] = useState("");
  return (
    <div css={[flex("column"), { height: "100%" }]}>
      <div css={[padding()]}>
        <TextField placeholder="Search here..." fullWidth value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div css={flex.flex(1)}>{withRouter(ConversationContainer, { query })}</div>
    </div>
  );
}
