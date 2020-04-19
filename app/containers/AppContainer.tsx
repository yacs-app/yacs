import React from "react";
import App from "../components/App";
import { Dispatch } from "redux";
import { connect } from "react-redux";
import { login } from "../store/auth/action";
import * as socket from "../socket";
import { AppState } from "../store";
import { createMuiTheme, ThemeProvider } from '@material-ui/core/styles';

const theme = createMuiTheme({
  palette: {
    primary: {
      main: '#008080',
    }
  },
});

import { IConversationState } from "../store/conversation/types";
import * as conversationAction from "../store/conversation/action";
interface IProps {
    dispatch: any;
    conversation: IConversationState;
}

class AppContainer extends React.Component<IProps> {
    public async componentDidMount() {
        const token = await this.props.dispatch(login());
        socket.connect(token);
        if (!this.props.conversation.isFetched) {
            const a = await this.props.dispatch(conversationAction.fetchAll());
        }
    }

    public render() {
        return (
          <ThemeProvider theme={theme}>
                <App isLoading={!this.props.conversation.isFetched} />
            </ThemeProvider>
        );
    }
}

const mapState = ({conversation}: AppState) => ({conversation});
const mapDispatch = (dispatch: Dispatch) => ({ dispatch });
export default connect(mapState, mapDispatch)(AppContainer);
