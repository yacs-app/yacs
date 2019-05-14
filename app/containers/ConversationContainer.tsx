import React from "react";
import Conversation from "../components/Conversation";
import {connect} from "react-redux";
import { AppState } from "../store";
import { ConversationStateInterface } from "../store/conversation/types";

interface PropsInterface {
    conversation: ConversationStateInterface;
}

class ConversationContainer extends React.Component<PropsInterface> {

    handleAddConversation = () => {
        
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
})

export default connect(mapState)(ConversationContainer);
