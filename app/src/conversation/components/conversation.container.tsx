import React from "react";
import { connect } from "react-redux";
import Conversation from "./Conversation";
import type { AppState } from "../../store";
import type { IConversationState, IConversation } from "../types";
import * as conversation from "../conversation.action";
import App from "../../layouts/App";
import { History } from "history";

interface IProps {
    conversation: IConversationState;
    dispatch: any;
    history: History;
    location: Location;
}

interface IState {
    query: string;
}

class ConversationContainer extends React.Component<IProps, IState> {
    state: IState = {
        query: "",
    };

    shouldComponentUpdate(nextProps: IProps) {
        return this.isActive(nextProps);
    }

    isActive(props: IProps) {
        return props.location.pathname === "/";
    }

    public handleSelectConversation = (c: IConversation) => {
        this.props.history.push(`/${c._id}`);
    };

    private handleAddConversation = async () => {
        const c: IConversation = await this.props.dispatch(conversation.add());
        this.props.history.push(`/${c._id}`);
    };

    handleSearch = (query: string) => {
        this.setState({ query });
    };

    public render() {
        console.log("rendering conversation container");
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
                    onAdd={this.handleAddConversation}
                    onSelect={this.handleSelectConversation}
                    conversations={conversations}
                />
            </App>
        );
    }
}

const mapState = (state: AppState) => ({
    conversation: state.conversation,
});

const mapDispatch = (dispatch: any) => ({ dispatch });
export default connect(mapState, mapDispatch)(ConversationContainer);
