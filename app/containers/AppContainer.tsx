import React from "react";
import { Dispatch } from "redux";
import { connect } from "react-redux";
import { createMuiTheme, ThemeProvider } from "@material-ui/core/styles";
import { hot } from "react-hot-loader/root";
import { withRouter, RouteComponentProps } from "react-router-dom";

import * as config from "./../config";
import { login } from "../store/auth/action";
import * as socket from "../socket";
import type { AppState } from "../store";
import Routes from "../components/Routes";
import App from "../components/layouts/App";
import styled from "styled-components";
interface IPushMessageProps {
    data?: {
        type: "redirect";
        uri: string;
    }
}

const LoadingContainer = styled.div`
    height: 100%;
    background-color: #fff;
`;

const theme = createMuiTheme({
  palette: {
    primary: {
      main: '#008080',
    }
  },
});

import { IConversationState } from "../store/conversation/types";
import * as conversationAction from "../store/conversation/action";
import Loading from "../components/Loading";

interface IProps extends RouteComponentProps {
    dispatch: any;
    conversation: IConversationState;
}

class AppContainer extends React.Component<IProps> {
    state = {
        isLoading: true
    }
    public async componentDidMount() {
        const token = await this.props.dispatch(login());
        socket.connect(token);
        if (!this.props.conversation.isFetched) {
            await this.props.dispatch(conversationAction.fetchAll());
        }
        this.registerPushMessage();
        this.setState({ isLoading: false });
    }
    
    registerPushMessage() {
        if (!('serviceWorker' in navigator)) {
            return;
        }
        navigator.serviceWorker.addEventListener("message", ({data} : IPushMessageProps) => {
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
                { this.state.isLoading ? <App title={config.app.name} noControls><Loading /></App> : <Routes /> }
            </ThemeProvider>
        );
    }
}

const mapState = ({conversation}: AppState) => ({conversation});
const mapDispatch = (dispatch: Dispatch) => ({ dispatch });
export default hot(
    connect(mapState, mapDispatch)(
    withRouter(AppContainer)
));
