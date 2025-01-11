import { Route, Routes } from "react-router";
import { ConversationPageDesktop } from "src/conversation/pages/desktop";
import { ChatPageDesktop } from "src/message/pages/desktop";
import { withRouter } from "src/router";
import PhotoComponent from "../../message/components/Photo";
import Details from "../../conversation/components/Details";
import { border } from "src/styles/css";

function ChatPage() {
  return (
    <>
      <div css={{ flex: 1 }}>{withRouter(ChatPageDesktop)}</div>
      <Routes>
        <Route path="/details" element={<Details />} />
      </Routes>
    </>
  );
}

export function HomePage() {
  return (
    <div css={{ display: "flex", height: "100%", overflow: "hidden" }}>
      <div css={[{ flexBasis: 400 }, border.right(1)]}>
        <ConversationPageDesktop />
      </div>
      <Routes>
        <Route path="/:conversation/*" element={<ChatPage />} />
        <Route path="/:conversation/photos/:photo" element={<PhotoComponent />} />
        <Route path="*" element={<div>Nothing exists</div>} />
      </Routes>
    </div>
  );
}
