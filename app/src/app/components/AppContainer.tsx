import React from "react";
import { hot } from "react-hot-loader/root";
import Routes from "./Routes";
import CallScreen from "../../call/components/CallScreen";
import { ThemeProvider as UITheme, createTheme as createUItheme } from "ui";
import { DialogProvider } from "../../../components/dialog";
import { useMessageListener } from "../hooks/service-worker";

const themeProps = {
    palette: {
        primary: {
            main: "#008080",
        },
    },
};

const theme = createUItheme(themeProps);

function App() {
    useMessageListener();
    return (
        <UITheme theme={theme}>
            <DialogProvider>
                <Routes />
                <CallScreen />
            </DialogProvider>
        </UITheme>
    );
}

export default hot(App);
