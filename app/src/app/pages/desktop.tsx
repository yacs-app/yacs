import { ConversationPageDesktop } from "src/conversation/pages/desktop";
import { ChatPageDesktop } from "src/message/pages/desktop";
import { withRouter } from "src/router";

export function AppPageDesktop() {
  return (
    <div css={{ display: "flex", height: "100%", overflow: "hidden" }}>
      <div css={{ flexBasis: 400, height: "100%" }}>
        <ConversationPageDesktop />
      </div>
      <div css={{ flex: 1 }}>{withRouter(ChatPageDesktop)}</div>
    </div>
  );
}
