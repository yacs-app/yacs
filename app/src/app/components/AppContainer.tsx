import React from "react";
import { hot } from "react-hot-loader/root";
import Routes from "./Routes";
import CallScreen from "../../call/components/CallScreen";
import { ThemeProvider as UITheme, createTheme as createUItheme } from "ui";
import { DialogProvider } from "components/dialog";
import { useMessageListener } from "../hooks/service-worker";
import { useProfile } from "src/profile/profile.hooks";
import { UpdateLocation } from "src/discover/components/update-location";

const themeProps = {
    palette: {
        primary: {
            main: "#34495E",
        },
    },
};

const theme = createUItheme(themeProps);

function App() {
    useMessageListener();
    const [profile] = useProfile();
    return (
        <UITheme theme={theme}>
            <DialogProvider>
                <Routes />
                <CallScreen />
                {profile.discover.enabled && <UpdateLocation interval={1800} />}
                {/* 30 minutes */}
            </DialogProvider>
        </UITheme>
    );
}

export default hot(App);
