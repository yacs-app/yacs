import React from "react";
import { hot } from "react-hot-loader/root";
import { withRouter, RouteComponentProps } from "react-router-dom";
import Routes from "./Routes";
import CallScreen from "../../call/components/CallScreen";
import { ThemeProvider as UITheme, createTheme as createUItheme } from "ui";
import { DialogProvider } from "../../../components/dialog";

interface IPushMessageProps {
    data?: {
        type: "redirect";
        uri: string;
    };
}

const themeProps = {
    palette: {
        primary: {
            main: "#008080",
        },
    },
};

const theme = createUItheme(themeProps);

interface IProps extends RouteComponentProps {}

class AppContainer extends React.Component<IProps> {
    public async componentDidMount() {
        this.initialize();
    }

    async initialize() {
        this.registerPushMessage();
    }

    registerPushMessage() {
        if (!("serviceWorker" in navigator)) {
            return;
        }
        navigator.serviceWorker.addEventListener("message", ({ data }: IPushMessageProps) => {
            if (!data) {
                return;
            }
            if (data.type === "redirect") {
                this.props.history.replace(data.uri);
            }
        });
    }

    public render() {
        return (
            <UITheme theme={theme}>
                <DialogProvider>
                    <Routes />
                    <CallScreen />
                </DialogProvider>
            </UITheme>
        );
    }
}

export default hot(withRouter(AppContainer));
