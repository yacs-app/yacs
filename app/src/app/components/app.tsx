import { ThemeProvider } from "@yacs/ui";
import { DialogProvider } from "src/components/dialog";
import { useMessageListener } from "../hooks/service-worker";
import { useProfile } from "src/profile/profile.hooks";
import { UpdateLocation } from "src/discover/components/update-location";
import { AppRoutes } from "../routes";
import { theme } from "src/theme";
import { CallScreen } from "../../call/components/call-screen";

export function App() {
  useMessageListener();
  const [profile] = useProfile();
  return (
    <ThemeProvider theme={theme}>
      <DialogProvider>
        <AppRoutes />
        <CallScreen />
        {profile.discover.enabled && <UpdateLocation interval={1800} />}
      </DialogProvider>
    </ThemeProvider>
  );
}
