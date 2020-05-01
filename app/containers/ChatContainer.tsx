import React from "react";
import { connect } from "react-redux";
import { RouteComponentProps, Route } from "react-router-dom";
import Chat from "../components/Chat";
import { sendMessage } from "../store/conversation/action";
import { History } from "history";
import { IConversation, IMessage } from "../store/conversation/types";
import { AppState } from "../store";
import * as conversationAction from "../store/conversation/action";
import * as notificationAction from "../store/notification/action";
import { IUser } from "../store/user/types";
import Error from "../components/Error";
import Time from "../libs/Time";
import App from "../components/layouts/App";
import Wait from "../components/Wait";
import Loading, { Center } from "../components/Loading";
import Alert from "@material-ui/lab/Alert";
import { IconButton, CircularProgress } from "@material-ui/core";
import CloseIcon from "@material-ui/icons/Close";
import DeleteIcon from "@material-ui/icons/Delete";
import CopyIcon from "@material-ui/icons/FileCopy";
import SelectAllIcon from "@material-ui/icons/SelectAll";
import { socket } from "../socket";
import AlertTitle from "@material-ui/lab/AlertTitle";
import PhotoComponent from "../components/chat/Photo";

interface IProps extends RouteComponentProps<{conversation: string}> {
    dispatch?: any;
    isConversationReady: boolean;
    history: History;
    conversation?: IConversation;
}

interface IState {
    isInvalid: boolean;
    isPaging: boolean;
    selected: Map<string, boolean>;
}
class ChatContainer extends React.Component<IProps, IState> {
    public state: IState = {
        isInvalid: false,
        isPaging: false,
        selected: new Map()
    };
    originalTitle?: string;
    private hasFinishedMessage = false;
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
        this.loadConversation();
        setTimeout(() => {
            this.setActiveConversation(id);
        }, 500);
    }
    
    updateSeen(messages: IMessage[]) {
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
        // Check if conversation has been removed while chatting
        if (this.props.conversation !== prev.conversation && !this.props.conversation) {
            this.setState({ isInvalid: true });
        }
    }
    
    setActiveConversation(id?: string) {
        console.log("Setting active: ", {id});
        this.props.dispatch(conversationAction.setActive(id!));
        if (id) {
            this.props.dispatch(notificationAction.clearByRef(id));
        }
    }
    
    updateHeader() {
        const user = this.props.conversation?.user;
        if (user) {
            document.title = `${user.name} ${ user.isOnline ? 'Online' : 'seen at ' + Time.format(user.lastSeen) }`
        }
    }
    
    handleDeleteSelected = async () => {
        if (!this.props.conversation) {
            return;
        }
        this.props.dispatch(
            conversationAction.removeMessages(this.props.conversation._id, this.state.selected)
        );
        this.handleClearSelection();
    }
    
    handleCopySelected = () => {
        let txt: string = "";
        for (const id of this.state.selected.keys()) {
            const message = this.props.conversation?.messages.find( m => m._id === id );
            if (!message) {
                continue;
            }
            if (txt) {
                txt += "\n";
            }
            txt += message.text;
        }
        navigator.clipboard.writeText(txt).then(() => {
            this.handleClearSelection();
        });
    }
    
    handleClearSelection = () => {
        this.setState({
            selected: new Map()
        });
    }
    
    handleSelectAll = () => {
        const d: Map<string, boolean> = new Map();
        this.props.conversation?.messages.forEach(m => {
            if (m.type === "info") {
                return;
            }
            d.set(m._id!, true)
        });
        this.setState({selected: d});
    }
    
    headerContent() {
        if (this.state.selected.size) {
            return (
                <div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
                    <IconButton style={{color: "#fff"}} onClick={this.handleClearSelection}><CloseIcon /></IconButton>
                    <span>{this.state.selected.size} Items</span>
                    <div>
                        <IconButton style={{color: "#fff"}} onClick={this.handleDeleteSelected} title="Delete"><DeleteIcon /></IconButton>
                        <IconButton style={{color: "#fff"}} onClick={this.handleCopySelected} title="Copy"><CopyIcon /></IconButton>
                        <IconButton style={{color: "#fff"}} onClick={this.handleSelectAll} title="Select All"><SelectAllIcon /></IconButton>
                    </div>
                </div>
            )
        }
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
        console.log("unmounting");
        this.setActiveConversation();
    }
    
    handleSelect = (id: string, isSelected: boolean) => {
        if (!isSelected) {
            const d = new Map(this.state.selected);
            d.delete(id);
            this.setState({
                selected: d
            })
        } else {
            const d = new Map(this.state.selected);
            d.set(id, true);
            this.setState({
                selected: d
            });
        }
    }

    handleScroll = async (e: any) => {
        if (this.hasFinishedMessage) {
            return;
        }
        if (this.state.isPaging) {
            return;
        }
        if (e.target.scrollTop > 5) {
            return;
        }
        this.setState({isPaging: true});
        const updated = await this.props.dispatch(
            conversationAction.fetchNextMessages(this.props.conversation!)
        );
        if (updated.length < 20) {
            this.hasFinishedMessage = true;
        }
        this.setState({ isPaging: false });
    }
    
    public render() {
        if (this.state.isInvalid) {
            return (
                <App>
                    <Center>
                        <Alert style={{textAlign: "left"}} severity="error">
                            <AlertTitle>Chat not found.</AlertTitle>  
                            Chat link is not valid, expired or deleted.
                        </Alert>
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
            <App noControls={Boolean(this.state.selected.size)} header={this.headerContent()}>
                <Chat onSend={this.handleSend}
                    onScroll={this.handleScroll}
                    isPaging={this.state.isPaging}
                    selected={this.state.selected}
                    onSelect={this.handleSelect}
                    onBack={this.handleBack}
                    onUserDetail={this.handleUserDetail}
                    conversation={this.props.conversation}
                />
            </App>
        );
    }
}

const mapState = ({ conversation }: AppState, props: IProps) => ({
    isConversationReady: conversation.isFetched,
    conversation: conversation.data.find((c) => c._id === props.match.params.conversation)
});

const mapDispath = (dispatch: any) => ({
    dispatch,
});
export default connect(mapState, mapDispath)(ChatContainer);
