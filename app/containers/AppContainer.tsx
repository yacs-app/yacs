import React from "react";
import { Dispatch } from "redux";
import { connect } from "react-redux";
import { createMuiTheme, ThemeProvider } from "@material-ui/core/styles";
import { hot } from "react-hot-loader/root";
import { withRouter, RouteComponentProps } from "react-router-dom";
import { IConversationState } from "../store/conversation/types";
import * as conversationAction from "../store/conversation/action";
import Loading, { Center } from "../components/Loading";
import Alert from "@material-ui/lab/Alert";
import { Button } from "@material-ui/core";
import * as config from "../config";
import { login } from "../store/auth/action";
import * as socket from "../socket";
import type { AppState } from "../store";
import Routes from "../components/Routes";
import App from "../components/layouts/App";
import CallScreen from "../components/chat/CallScreen";

interface IPushMessageProps {
    data?: {
        type: "redirect";
        uri: string;
    };
}

const theme = createMuiTheme({
    palette: {
        primary: {
            main: "#008080",
        },
    },
});

interface IProps extends RouteComponentProps {
    dispatch: any;
    conversation: IConversationState;
}

interface IState {
    isLoading: boolean;
    error?: string;
}
class AppContainer extends React.Component<IProps, IState> {
    state: IState = {
        isLoading: true,
    };

    public async componentDidMount() {
        this.initialize();
    }

    async initialize() {
        try {
            this.setState({ isLoading: true, error: undefined });
            const token = await this.props.dispatch(login());
            socket.connect(token);
            if (!this.props.conversation.isFetched) {
                await this.props.dispatch(conversationAction.fetchAll());
            }
            this.registerPushMessage();
            this.setState({ isLoading: false });
        } catch (err) {
            this.setState({
                isLoading: false,
                error: err.response?.data ?? err.message,
            });
        }
    }

    registerPushMessage() {
        if (!("serviceWorker" in navigator)) {
            return;
        }
        navigator.serviceWorker.addEventListener(
            "message",
            ({ data }: IPushMessageProps) => {
                if (!data) {
                    return;
                }
                if (data.type === "redirect") {
                    this.props.history.replace(data.uri);
                }
            }
        );
    }

    renderError() {
        return (
            <Center>
                <Alert severity="error">
                    {this.state.error}
                    <Button color="inherit" onClick={() => this.initialize()}>
                        Reload
                    </Button>
                </Alert>
            </Center>
        );
    }

    renderApp() {
        if (!this.state.isLoading && !this.state.error) {
            return <Routes />;
        }

        return (
            <App title={config.app.name} noControls>
                {this.state.error ? this.renderError() : <Loading />}
            </App>
        );
    }

    public render() {
        return (
            <ThemeProvider theme={theme}>
                {this.renderApp()}
                <CallScreen />
            </ThemeProvider>
        );
    }
}

const mapState = ({ conversation }: AppState) => ({ conversation });
const mapDispatch = (dispatch: Dispatch) => ({ dispatch });
export default hot(connect(mapState, mapDispatch)(withRouter(AppContainer)));
