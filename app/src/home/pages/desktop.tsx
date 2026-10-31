import { Route, Routes } from "react-router";
import { ConversationPageDesktop } from "src/conversation/pages/desktop";
import { ChatPageDesktop } from "src/message/pages/desktop";
import { withRouter } from "src/router";
import { Photo as PhotoComponent } from "../../message/components/photo";
import { DetailsPage } from "../../conversation/components/details";
import { componentLoader } from "src/components/component-loader";
const Home = componentLoader(() => import("src/conversation/components/home").then((module) => module.Home));

function ChatPage() {
  return <div className="min-w-0 flex-1">{withRouter(ChatPageDesktop)}</div>;
}

function DetailsPane() {
  return (
    <div className="h-full min-w-0 flex-1">
      <DetailsPage />
    </div>
  );
}

export function HomePage() {
  return (
    <div className="flex h-full overflow-hidden">
      <div className="w-[360px] min-w-[300px] shrink-0 border-r border-line">
        <ConversationPageDesktop />
      </div>
      <Routes>
        <Route path="/:conversation/details" element={<DetailsPane />} />
        <Route path="/:conversation/*" element={<ChatPage />} />
        <Route path="/:conversation/photos/:photo" element={<PhotoComponent />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </div>
  );
}
