import CallScreen from "../../call/components/CallScreen";
import { ThemeProvider, createTheme } from "@yacs/ui";
import { DialogProvider } from "src/components/dialog";
import { useMessageListener } from "../hooks/service-worker";
import { useProfile } from "src/profile/profile.hooks";
import { UpdateLocation } from "src/discover/components/update-location";
import { AppRoutes } from "../routes";

const themeProps = {
  palette: {
    primary: {
      main: "#34495E",
    },
  },
};

const theme = createTheme(themeProps);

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
