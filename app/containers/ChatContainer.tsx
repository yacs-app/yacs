import React from "react";
import { connect } from "react-redux";
import { Dispatch, AnyAction } from "redux";
import Chat from "../components/Chat";
import {sendMessage} from "../store/conversation/action";
import { History } from "history";
import { IConversation, IConversationState } from "../store/conversation/types";
import { AppState } from "../store";
import * as conversationAction from "../store/conversation/action";
import { IUser } from "../store/user/types";
import Error from "../components/Error";
import { IHeader } from "../components/App";

interface IProps {
    dispatch: any;
    history: History;
    conversation?: IConversation;
    match: any;
    setHeader(header: IHeader): void;
}

interface IState {
    conversation?: IConversation;
}
class ChatContainer extends React.Component<IProps, IState> {
    public state: IState = {};

    public handleSend = (message: string) => {
        if (this.props.conversation) {
            this.props.dispatch(sendMessage(this.props.conversation, message));
        }
    }

    public handleBack = () => {
        this.props.history.push("/");
    }

    public async loadConversation() {
        if (!this.props.conversation || !this.props.conversation.isFetched) {
            this.props.dispatch(conversationAction.fetch(this.props.match.params.conversation));
        }
    }

    public componentDidMount() {
        this.props.setHeader({
            back: "/",
            content: "Conversation details"
        });
       this.loadConversation();
    }

    public handleUserDetail(user: IUser) {
        console.log(user);
    }

    public render() {
        if (!this.props.conversation) {
            return <Error centered message="Conversation has been destroyed or not valid url" />
        }
        return (
            <Chat onSend={this.handleSend}
                onBack={this.handleBack}
                onUserDetail={this.handleUserDetail}
                conversation={this.props.conversation}
            />
        );
    }
}

const mapState = ({conversation}: AppState, props: any) => ({
    conversation: conversation.data.find((c) => c._id === props.match.params.conversation)
});

const mapDispath = (dispatch: any) => ({
    dispatch,
});
export default connect(mapState, mapDispath)(ChatContainer);
