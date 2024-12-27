import { Route, Routes } from "react-router";
import Share from "src/conversation/components/Share";
import DiscoverPage from "src/discover/components/discover.page";
import { Settings } from "src/settings";
import Connect from "../components/Connect";
import { UserPage } from "src/user/components/user";
import PhotoComponent from "../../message/components/Photo";
import Details from "../../conversation/components/Details";
import { AppPageDesktop } from "../pages/desktop";

export function DesktopRoutes() {
  return (
    <>
      <Routes>
        <Route path="/:conversation?" element={<AppPageDesktop />} />
        <Route path="/@/:user" element={<UserPage />} />
        <Route path="/~/:token" element={<Connect />} />
        <Route path="/share" element={<Share />} />
        <Route path="/setting" element={<Settings />} />
        <Route path="/discover" element={<DiscoverPage />} />
      </Routes>
      <Routes>
        <Route path="/:conversation/photos/:photo" element={<PhotoComponent />} />
        <Route path="/:conversation/details" element={<Details />} />
      </Routes>
    </>
  );
}
