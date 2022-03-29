import React from "react";
import { createTheme, ThemeProvider } from "@material-ui/core/styles";
import { hot } from "react-hot-loader/root";
import { withRouter, RouteComponentProps } from "react-router-dom";
import Routes from "./Routes";
import CallScreen from "../../call/components/CallScreen";
import { ThemeProvider as UITheme, createTheme as createUItheme } from "ui";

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

const theme = createTheme(themeProps);
const theme2 = createUItheme(themeProps);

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
            <ThemeProvider theme={theme}>
                <UITheme theme={theme2}>
                    <Routes />
                    <CallScreen />
                </UITheme>
            </ThemeProvider>
        );
    }
}

export default hot(withRouter(AppContainer));
