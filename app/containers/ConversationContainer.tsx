import React from "react";
import Conversation from "../components/Conversation";
import {connect} from "react-redux";
import { AppState } from "../store";
import { ConversationStateInterface, ConversationInterface } from "../store/conversation/types";
import * as conversation from "../store/conversation/action";

interface IProps {
    conversation: ConversationStateInterface;
    dispatch: any;
}

class ConversationContainer extends React.Component<IProps> {

    private handleAddConversation = async () => {
        const c: ConversationInterface = await this.props.dispatch(conversation.add());
        // this.props.history.push(`/${c._id}`);
    }

    public render() {
        return (
            <Conversation
                onAdd={this.handleAddConversation}
                conversations={this.props.conversation.data}/>
        );
    }
}

const mapState = (state: AppState) => ({
    conversation: state.conversation
});
const mapDispatch = (dispatch: any) => ({ dispatch });
export default connect(mapState, mapDispatch)(ConversationContainer);
