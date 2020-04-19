import React from "react";
import { connect } from "react-redux";
import Chat from "../components/Chat";
import {sendMessage} from "../store/conversation/action";
import { History } from "history";
import { IConversation } from "../store/conversation/types";
import { AppState } from "../store";
import * as conversationAction from "../store/conversation/action";
import * as notificationAction from "../store/notification/action";
import { IUser } from "../store/user/types";
import Error from "../components/Error";
import { IHeader } from "../components/App";
import Time from "../libs/Time";
import App from "../components/layouts/App";
import Wait from "../components/Wait";

interface IProps {
    dispatch?: any;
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
    originalTitle?: string;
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
        this.originalTitle = document.title;
        this.setActiveConversation(this.props.match.params.conversation);
        this.updateHeader();
        this.updateSeen();
        this.loadConversation();
    }
    
    updateSeen() {
        if (this.props.conversation?.isFetched) {
            this.props.dispatch(
                conversationAction.updateSeen(this.props.conversation.messages)
            );
        }
    }
    
    componentDidUpdate(prev: IProps) {
        console.log('updated', this.props.match.params, prev.match.params);
        if (this.props.match.params.conversation !== prev.match.params.conversation) {
            this.setActiveConversation(this.props.match.params.conversation);
            this.updateSeen();
        }
    }
    
    setActiveConversation(id: string) {
        console.log("setting active", id);
        this.props.dispatch(conversationAction.setActive(id));
        this.props.dispatch(notificationAction.clearByRef(id));
    }
    
    updateHeader() {
        const user = this.props.conversation?.user;
        if (user) {
            document.title = `${user.name} ${ user.isOnline ? 'Online' : 'seen at ' + user.lastSeen }`
        }
    }
    headerContent() {
        const conversation = this.props.conversation!;
        const user = this.props.conversation?.user;
        if (!user) {
            return null;
        }
        return (
            <div>
                <div>{user.name}</div>
                <div>
                    {
                        conversation.isTyping ? <Wait style={{fontSize: "0.9em"}}>Typing</Wait> :
                        (user.isOnline ? 'online' : <span>Last seen <Time value={user.lastSeen} /></span>)
                    }
                </div>
            </div>
        )
    }

    public handleUserDetail(user: IUser) {
    }
    
    componentWillUnmount() {
        if (this.originalTitle) {
            document.title  = this.originalTitle;
        }
        this.props.dispatch(conversationAction.setActive(""));
    }
    
    public render() {
        if (!this.props.conversation) {
            return <Error centered message="Conversation has been destroyed or not valid url" />
        }
        return (
            <App header={this.headerContent()}>
                <Chat onSend={this.handleSend}
                    onBack={this.handleBack}
                    onUserDetail={this.handleUserDetail}
                    conversation={this.props.conversation}
                />
            </App>
        );
    }
}

const mapState = ({conversation}: AppState, props: IProps) => ({
    conversation: conversation.data.find((c) => c._id === props.match.params.conversation)
});

const mapDispath = (dispatch: any) => ({
    dispatch,
});
export default connect(mapState, mapDispath)(ChatContainer);
