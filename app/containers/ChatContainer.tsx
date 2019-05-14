import React from "react";
import { connect } from "react-redux";
import { Dispatch, AnyAction } from "redux";
import Chat from "../components/Chat";
import {sendMessage} from "../store/conversation/action";
interface IProps {
    dispatch: Dispatch;
}
class ChatContainer extends React.Component<IProps> {

    public handleSend = (message: string) => {
        // this.props.dispatch(sendMessage(this.props.conversation, message));
    }

    public render() {
        return (
            <Chat onSend={this.handleSend} />
        );
    }
}

const mapState = null;
const mapDispath = (dispatch: Dispatch<AnyAction>) => ({
    dispatch,
});
export default connect(mapState, mapDispath)(ChatContainer);
