import React from "react";
import Conversation from "../components/Conversation";
import {connect} from "react-redux";
import { AppState } from "../store";
import { IConversationState, IConversation } from "../store/conversation/types";
import * as conversation from "../store/conversation/action";
import { History } from "history";
import { IAuthState } from "../store/auth/types";
import { IHeader } from "../components/App";
import App from "../components/layouts/App";

interface IProps {
    conversation: IConversationState;
    auth: IAuthState;
    dispatch: any;
    history: History;
    setHeader(header: IHeader):void;
}

class ConversationContainer extends React.Component<IProps> {

    private handleAddConversation = async () => {
        const c: IConversation = await this.props.dispatch(conversation.add());
        this.props.history.push(`/${c._id}`);
    }

    public handleSelectConversation = (c: IConversation) => {
        this.props.history.push(`/${c._id}`);
    }
    
    componentDidMount() {
        console.log("Mounting again");
        this.props.setHeader({
            content: "Conversations"
        })
    }

    public render() {
        return (
            <App title="YACS">
                <Conversation
                    isLoading={this.props.conversation.isLoading}
                    onAdd={this.handleAddConversation}
                    onSelect={this.handleSelectConversation}
                    conversations={this.props.conversation.data} />
            </App>
        );
    }
}

const mapState = (state: AppState) => ({
    auth: state.auth,
    conversation: state.conversation
});
const mapDispatch = (dispatch: any) => ({ dispatch });
export default connect(mapState, mapDispatch)(ConversationContainer);
