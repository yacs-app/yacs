import React from "react";
import { Dispatch } from "redux";
import { connect } from "react-redux";
import { createMuiTheme, ThemeProvider } from '@material-ui/core/styles';
import { hot } from "react-hot-loader/root";
import { withRouter, RouteComponentProps } from "react-router-dom";
import { login } from "../store/auth/action";
import * as socket from "../socket";
import { AppState } from "../store";
import App from "../components/App";
interface IPushMessageProps {
    data?: {
        type: "redirect";
        uri: string;
    }
}

const theme = createMuiTheme({
  palette: {
    primary: {
      main: '#008080',
    }
  },
});

import { IConversationState } from "../store/conversation/types";
import * as conversationAction from "../store/conversation/action";

interface IProps extends RouteComponentProps {
    dispatch: any;
    conversation: IConversationState;
}

class AppContainer extends React.Component<IProps> {
    public async componentDidMount() {
        const token = await this.props.dispatch(login());
        socket.connect(token);
        if (!this.props.conversation.isFetched) {
            await this.props.dispatch(conversationAction.fetchAll());
        }
        this.registerPushMessage();
    }
    
    registerPushMessage() {
        if (!('serviceWorker' in navigator)) {
            return;
        }
        navigator.serviceWorker.addEventListener("message", ({data} : IPushMessageProps) => {
            if (!data) {
                return;
            }
            console.log("data recieved");
            if (data.type === "redirect") {
                this.props.history.replace(data.uri);
            }
        });
    }
    
    public render() {
        return (
            <ThemeProvider theme={theme}>
                <App />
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
