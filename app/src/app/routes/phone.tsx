import React from "react";
import { ChatPagePhone } from "src/message/pages/phone";
import { Route, Routes as Switch, useLocation } from "react-router";
import { Settings } from "../../settings";
import "../styles/main.scss";
import PhotoComponent from "../../message/components/Photo";
import Connect from "../components/Connect";
import Details from "../../conversation/components/Details";
import Share from "../../conversation/components/Share";
import DiscoverPage from "../../discover/components/discover.page";
import { UserPage } from "src/user/components/user";
import { withRouter } from "src/router";
import { ConversationPagePhone } from "src/conversation/pages/phone";

export interface IHeader {
  back?: string;
  content: React.ReactNode;
}

export function PhoneRoutes() {
  const location = useLocation();
  // const key = useMemo(() => location.pathname.split("/")[1], [location.pathname]);
  return (
    <>
      <Switch>
        <Route path="/" element={<ConversationPagePhone />} />
        <Route
          path="*"
          element={
            <>
              <Switch location={location}>
                <Route path="/@/:user" element={<UserPage />} />
                <Route path="/~/:token" element={<Connect />} />
                <Route path="/share" element={<Share />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/discover" element={<DiscoverPage />} />
                <Route path="/connect/:user" element={<Connect />} />
                <Route path="/:conversation" element={withRouter(ChatPagePhone)} />
              </Switch>
              <Switch location={location}>
                <Route path="/:conversation/photos/:photo" element={<PhotoComponent />} />
                <Route path="/:conversation/details" element={<Details />} />
              </Switch>
            </>
          }
        />
      </Switch>
    </>
  );
}
