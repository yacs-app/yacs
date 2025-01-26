import React, { useMemo, type PropsWithChildren } from "react";
import { ChatPagePhone } from "src/message/pages/phone";
import { Route, Routes as Switch, useLocation } from "react-router";
import "../styles/main.scss";
import PhotoComponent from "../../message/components/Photo";
import Connect from "../components/Connect";
import { DetailsPage } from "../../conversation/components/Details";
import Share from "../../conversation/components/Share";
import DiscoverPage from "../../discover/components/discover.page";
import { UserPage } from "src/user/components/user";
import { ConversationPagePhone } from "src/conversation/pages/phone";
import { SettingsPagePhone } from "src/settings/pages/phone";
import { motion, type AnimationProps, AnimatePresence } from "framer-motion";
import { shadow } from "src/styles/css";
import { isIOS } from "src/device";

const User = motion.create(UserPage);
const Settings = motion.create(SettingsPagePhone);
const Chats = motion.create(ChatPagePhone);
const Details = motion.create(DetailsPage);

const animation: AnimationProps = {
  transition: {
    ease: "easeOut",
  },
  initial: {
    transform: "translateX(100%)",
    opacity: 0,
  },

  exit: isIOS
    ? undefined
    : {
        transform: "translateX(100%)",
        opacity: 0,
      },

  animate: {
    transform: "translateX(0)",
    opacity: 1,
  },
};

export interface IHeader {
  back?: string;
  content: React.ReactNode;
}

function Animated({ children }: PropsWithChildren) {
  if (isIOS) {
    return children;
  }
  return <AnimatePresence>{children}</AnimatePresence>;
}

export function PhoneRoutes() {
  const location = useLocation();
  const key = useMemo(() => location.pathname.split("/")[1], [location.pathname]);
  return (
    <>
      <ConversationPagePhone />
      <Animated>
        <Switch key={key} location={location}>
          <Route path="/@/:user" element={<User />} />
          <Route path="/~/:token" element={<Connect />} />
          <Route path="/share" element={<Share />} />
          <Route path="/settings" element={<Settings css={shadow()} key={location.pathname} {...animation} />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/connect/:user" element={<Connect />} />
          <Route
            path="/:conversation/*"
            element={
              <>
                <Chats key={key} {...animation} />
                <Switch key={location.pathname}>
                  <Route path="/photos/:photo" element={<PhotoComponent />} />
                  <Route path="/details" element={<Details key={location.pathname} />} />
                </Switch>
              </>
            }
          />
        </Switch>
      </Animated>
    </>
  );
}
