import React from "react";
import { createTheme, ThemeProvider } from "@material-ui/core/styles";
import { hot } from "react-hot-loader/root";
import { withRouter, RouteComponentProps } from "react-router-dom";
import Routes from "../../../components/Routes";
import CallScreen from "../../call/components/CallScreen";

interface IPushMessageProps {
    data?: {
        type: "redirect";
        uri: string;
    };
}

const theme = createTheme({
    palette: {
        primary: {
            main: "#008080"
        }
    }
});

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
                <Routes />
                <CallScreen />
            </ThemeProvider>
        );
    }
}

export default hot(withRouter(AppContainer));
