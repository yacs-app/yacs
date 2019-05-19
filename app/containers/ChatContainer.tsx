import React from "react";
import { connect } from "react-redux";
import { Dispatch, AnyAction } from "redux";
import Chat from "../components/Chat";
import {sendMessage} from "../store/conversation/action";
import { History } from "history";
import { IConversation, IConversationState } from "../store/conversation/types";
import { AppState } from "../store";
import * as conversationAction from "../store/conversation/action";
interface IProps {
    dispatch: any;
    history: History;
    conversation: IConversationState;
    match: any;
}

interface IState {
    conversation?: IConversation;
}
class ChatContainer extends React.Component<IProps, IState> {
    public state: IState = {};

    public handleSend = (message: string) => {
        if (this.state.conversation) {
            this.props.dispatch(sendMessage(this.state.conversation, message));
        }
    }

    public handleBack = () => {
        this.props.history.push("/");
    }

    private setConversationState() {
        const conversation = this.props.conversation.data.find((c) => c._id === this.props.match.params.conversation);
        if (conversation) {
            this.setState({ conversation });
        }
        if (this.props.conversation.isFetched) {
            this.props.dispatch(conversationAction.fetch(this.props.match.params.conversation));
        }
    }

    public componentDidMount() {
        this.setConversationState();
    }

    public componentDidUpdate(prevProps: IProps) {
        if (prevProps.conversation !== this.props.conversation) {
            this.setConversationState();
        }
    }

    public render() {
        if (!this.state.conversation) {
            return <div>No Conversation found</div>;
        }
        return (
            <Chat onSend={this.handleSend}
                onBack={this.handleBack}
                messages={this.state.conversation.messages}
            />
        );
    }
}

const mapState = ({conversation}: AppState) => ({conversation});
const mapDispath = (dispatch: any) => ({
    dispatch,
});
export default connect(mapState, mapDispath)(ChatContainer);
