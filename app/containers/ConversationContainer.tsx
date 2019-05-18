import React from "react";
import Conversation from "../components/Conversation";
import {connect} from "react-redux";
import { AppState } from "../store";
import { IConversationState, IConversation } from "../store/conversation/types";
import * as conversation from "../store/conversation/action";
import { History } from "history";

interface IProps {
    conversation: IConversationState;
    dispatch: any;
    history: History;
}

class ConversationContainer extends React.Component<IProps> {

    private handleAddConversation = async () => {
        const c: IConversation = await this.props.dispatch(conversation.add());
        this.props.history.push(`/${c._id}`);
    }

    public handleSelectConversation = (c: IConversation) => {
        this.props.history.push(`/${c._id}`);
    }

    public render() {
        return (
            <Conversation
                onAdd={this.handleAddConversation}
                onSelect={this.handleSelectConversation}
                conversations={this.props.conversation.data}/>
        );
    }
}

const mapState = (state: AppState) => ({
    conversation: state.conversation
});
const mapDispatch = (dispatch: any) => ({ dispatch });
export default connect(mapState, mapDispatch)(ConversationContainer);
