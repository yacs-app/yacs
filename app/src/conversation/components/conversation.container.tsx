import React from "react";
import { connect } from "react-redux";
import { ConversationList as Conversation } from "./Conversation";
import type { AppState } from "../../store";
import type { IConversationState, IConversation } from "../types";
import * as conversation from "../conversation.action";
import type { RouteProps } from "src/router";

interface IProps extends RouteProps {
  conversation: IConversationState;
  dispatch: any;
  location: Location;
  query?: string;
}
interface IState {}

class ConversationContainer extends React.Component<IProps, IState> {
  public handleSelectConversation = (c: IConversation) => {
    this.props.navigate(`/${c._id}`);
  };

  private handleAddConversation = async () => {
    const c: IConversation = await this.props.dispatch(conversation.add());
    this.props.navigate(`/${c._id}`);
  };

  handleSearch = (query: string) => {
    this.setState({ query });
  };

  public render() {
    let conversations = this.props.conversation.data;
    if (this.props.query) {
      conversations = this.props.conversation.data.filter((conv) => {
        const q = new RegExp(`${this.props.query}`, "i");
        return q.test(conv.user?.name ?? "") || q.test(conv.name || "");
      });
    }

    return (
      <Conversation
        length={this.props.conversation.data.length}
        onAdd={this.handleAddConversation}
        onSelect={this.handleSelectConversation}
        conversations={conversations}
      />
    );
  }
}

const mapState = (state: AppState) => ({
  conversation: state.conversation,
});

const mapDispatch = (dispatch: any) => ({ dispatch });
export default connect(mapState, mapDispatch)(ConversationContainer);
