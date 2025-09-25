import { Route, Routes } from "react-router";
import ConversationPageDesktop from "src/conversation/pages/desktop";
import { ChatPageDesktop } from "src/message/pages/desktop";
import { withRouter } from "src/router";
import { Photo as PhotoComponent } from "../../message/components/photo";
import { DetailsPage } from "../../conversation/components/details";
import { border } from "src/styles/css";
import componentLoader from "src/components/component-loader";
const Home = componentLoader(() => import("src/conversation/components/home"));

function ChatPage() {
  return (
    <>
      <div css={{ flex: 1 }}>{withRouter(ChatPageDesktop)}</div>
      <Routes>
        <Route path="/details" element={<DetailsPage />} />
      </Routes>
    </>
  );
}

export default function HomePage() {
  return (
    <div css={{ display: "flex", height: "100%", overflow: "hidden" }}>
      <div css={[{ flexBasis: 400, minWidth: 280 }, border.right(1)]}>
        <ConversationPageDesktop />
      </div>
      <Routes>
        <Route path="/:conversation/*" element={<ChatPage />} />
        <Route path="/:conversation/photos/:photo" element={<PhotoComponent />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </div>
  );
}
