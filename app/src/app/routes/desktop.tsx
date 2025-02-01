import { Route, Routes } from "react-router";
import Share from "src/conversation/components/Share";
import DiscoverPage from "src/discover/components/discover.page";
import { Connect } from "../components/connect";
import { UserPage } from "src/user/components/user";

import { HomePage } from "src/home/pages/desktop";
import { DesktopApp } from "src/layouts/desktop";
import { SettingsPageDesktop } from "src/settings/pages/desktop";

export function DesktopRoutes() {
  return (
    <DesktopApp>
      <Routes>
        <Route path="/@/:user" element={<UserPage />} />
        <Route path="/~/:token" element={<Connect />} />
        <Route path="/share" element={<Share />} />
        <Route path="/settings" element={<SettingsPageDesktop />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </DesktopApp>
  );
}
