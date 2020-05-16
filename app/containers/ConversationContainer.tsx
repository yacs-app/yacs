import React from "react";
import Conversation from "../components/Conversation";
import { connect } from "react-redux";
import type { AppState } from "../store";
import type { IConversationState, IConversation } from "../store/conversation/types";
import * as conversation from "../store/conversation/action";
import { History } from "history";
import type { IAuthState } from "../store/auth/types";
import App from "../components/layouts/App";

interface IProps {
    conversation: IConversationState;
    auth: IAuthState;
    dispatch: any;
    history: History;
}

interface IState {
    conversations: IConversation[];
}

class ConversationContainer extends React.Component<IProps, IState> {
    state: IState = {
        conversations: []
    };
    private handleAddConversation = async () => {
        const c: IConversation = await this.props.dispatch(conversation.add());
        this.props.history.push(`/${c._id}`);
    }

    public handleSelectConversation = (c: IConversation) => {
        this.props.history.push(`/${c._id}`);
    }

    componentDidUpdate(prev: IProps) {
        if (prev.conversation.data !== this.props.conversation.data) {
            this.setState({ conversations: this.props.conversation.data });
        }
    }

    handleSearch = (query: string) => {
        const conversations = this.props.conversation.data.filter(c => (new RegExp(query, "i")).test(c.user?.name ?? ""));
        this.setState({ conversations })
    };

    public render() {
        return (
            <App key="conversations" title="YACS" root onSearch={this.handleSearch}>
                <Conversation
                    length={this.props.conversation.data.length}
                    isLoading={this.props.conversation.isLoading}
                    onAdd={this.handleAddConversation}
                    onSelect={this.handleSelectConversation}
                    conversations={this.state.conversations} />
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
