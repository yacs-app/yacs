import React from "react";
import App from "../components/App";
import { Dispatch } from "redux";
import { connect } from "react-redux";
import { login } from "../store/auth/action";
import * as socket from "../socket";
import { AppState } from "../store";
import { IConversationState } from "../store/conversation/types";
import * as conversation from "../store/conversation/action";
interface IProps {
    dispatch: any;
    conversation: IConversationState
}

class AppContainer extends React.Component<IProps> {
    public async componentDidMount() {
        const token = await this.props.dispatch(login());
        socket.connect(token);
        if (!this.props.conversation.isFetched) {
            this.props.dispatch(conversation.fetch());
        }
    }

    public render() {
        return <App isLoading={!this.props.conversation.isFetched} />;
    }
}

const mapState = ({conversation}: AppState) => ({conversation});
const mapDispatch = (dispatch: Dispatch) => ({ dispatch });
export default connect(mapState, mapDispatch)(AppContainer);
