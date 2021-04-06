/* eslint-disable import/no-extraneous-dependencies */
import React from "react";
import { connect } from "react-redux";
import { History } from "history";

import Conversation from "../components/Conversation";
import type { AppState, Dispatch } from "../store";
import type { IConversationState, IConversation } from "../store/conversation/types";
import * as conversation from "../store/conversation/action";
import type { IAuthState } from "../store/auth/types";
import App from "../components/layouts/App";

interface IProps {
    conversation: IConversationState;
    auth: IAuthState;
    dispatch: any;
    history: History;
}

interface IState {
    query: string;
}

class ConversationContainer extends React.Component<IProps, IState> {
    state: IState = {
        query: ""
    };

    private handleAddConversation = async () => {
        const c: IConversation = await this.props.dispatch(conversation.add());
        this.props.history.push(`/${c._id}`);
    };

    public handleSelectConversation = (c: IConversation) => {
        this.props.history.push(`/${c._id}`);
    };

    shouldComponentUpdate(nextProps: IProps) {
        return !nextProps.conversation.active;
    }

    handleSearch = (query: string) => {
        this.setState({ query });
    };

    public render() {
        let conversations = this.props.conversation.data;
        if (this.state.query) {
            conversations = this.props.conversation.data.filter((conv) => {
                const q = new RegExp(`${this.state.query}`, "i");
                return q.test(conv.user?.name ?? "") || q.test(conv.name || "");
            });
        }

        return (
            <App title="YACS" root onSearch={this.handleSearch}>
                <Conversation
                    length={this.props.conversation.data.length}
                    isLoading={this.props.conversation.isLoading}
                    onAdd={this.handleAddConversation}
                    onSelect={this.handleSelectConversation}
                    conversations={conversations}
                />
            </App>
        );
    }
}

const mapState = (state: AppState) => ({
    auth: state.auth,
    conversation: state.conversation
});

const mapDispatch = (dispatch: Dispatch) => ({ dispatch });
export default connect(mapState, mapDispatch)(ConversationContainer);
