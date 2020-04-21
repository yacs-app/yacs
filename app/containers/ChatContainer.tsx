import React from "react";
import { connect } from "react-redux";
import { RouteComponentProps } from "react-router-dom";
import Chat from "../components/Chat";
import {sendMessage} from "../store/conversation/action";
import { History } from "history";
import { IConversation, IMessage } from "../store/conversation/types";
import { AppState } from "../store";
import * as conversationAction from "../store/conversation/action";
import * as notificationAction from "../store/notification/action";
import { IUser } from "../store/user/types";
import Error from "../components/Error";
import { IHeader } from "../components/App";
import Time from "../libs/Time";
import App from "../components/layouts/App";
import Wait from "../components/Wait";
import Loading, { Center } from "../components/Loading";
import Alert from "@material-ui/lab/Alert";

interface IProps extends RouteComponentProps<{conversation: string}> {
    dispatch?: any;
    isConversationReady: boolean;
    history: History;
    conversation?: IConversation;
    setHeader(header: IHeader): void;
}

interface IState {
    isInvalid: boolean;
}
class ChatContainer extends React.Component<IProps, IState> {
    public state: IState = {
        isInvalid: false
    };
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
        const id = this.props.match.params.conversation;
        if (!this.props.isConversationReady) {
            return;
        }
        if (this.props.conversation && this.props.conversation.isFetched) {
            this.updateSeen(this.props.conversation.messages);
            return;
        }
        try {
            const conversation = await this.props.dispatch(conversationAction.fetch(id));
            this.updateSeen(conversation.messages);
        } catch(err) {
            this.setState({ isInvalid: true });
        }
    }

    public componentDidMount() {
        this.originalTitle = document.title;
        const id = this.props.match.params.conversation;
        this.setActiveConversation(id);
        this.loadConversation();
    }
    
    updateSeen(messages: IMessage[]) {
        console.log("Updating seen", messages);
        this.props.dispatch(
            conversationAction.updateSeen(messages)
        );
    }
    
    componentDidUpdate(prev: IProps) {
        const id = this.props.match.params.conversation;
        if (this.props.isConversationReady !== prev.isConversationReady) {
            this.loadConversation();
        }
        if (id !== prev.match.params.conversation) {
            this.loadConversation();
            this.setActiveConversation(id);
        }
    }
    
    setActiveConversation(id: string) {
        console.log("Setting active", id);
        this.props.dispatch(conversationAction.setActive(id));
        this.props.dispatch(notificationAction.clearByRef(id));
    }
    
    updateHeader() {
        const user = this.props.conversation?.user;
        if (user) {
            document.title = `${user.name} ${ user.isOnline ? 'Online' : 'seen at ' + Time.format(user.lastSeen) }`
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
                <div><strong>{user.name}</strong></div>
                <div style={{fontSize: "0.9em"}}>
                    {
                        conversation.isTyping ? <Wait>typing</Wait> :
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
        this.setActiveConversation("");
    }
    
    public render() {
        if (this.state.isInvalid) {
            return (
                <App>
                    <Center>
                        <Alert severity="error">Conversation link is not valid or expired</Alert>
                    </Center>
                </App>
            )
        }
        if (!this.props.isConversationReady || !this.props.conversation) {
            return (
                <App><Loading /></App>
            );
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
    isConversationReady: conversation.isFetched,
    conversation: conversation.data.find((c) => c._id === props.match.params.conversation)
});

const mapDispath = (dispatch: any) => ({
    dispatch,
});
export default connect(mapState, mapDispath)(ChatContainer);
