import React from "react";
import { connect } from "react-redux";
import { RouteComponentProps } from "react-router-dom";
import Chat from "./Chat";
import { sendMessage } from "../../message/message.service";
import { History } from "history";
import { IConversation } from "../../conversation/types";
import { AppState } from "../../store";
import * as conversationAction from "../../conversation/conversation.action";
import * as notificationAction from "../../notification/notification.action";
import Time from "../../../libs/Time";
import App from "../../layouts/App";
import Wait from "../../../components/ui/Wait";
import Loading, { Center } from "../../../components/ui/Loading";
import Alert from "@material-ui/lab/Alert";
import IconButton from "@material-ui/core/IconButton";
import CloseIcon from "@material-ui/icons/Close";
import DeleteIcon from "@material-ui/icons/Delete";
import CopyIcon from "@material-ui/icons/FileCopy";
import SelectAllIcon from "@material-ui/icons/SelectAll";
import AlertTitle from "@material-ui/lab/AlertTitle";
import ButtonBase from "@material-ui/core/ButtonBase";
import { sleep } from "../../../libs/timer";
import * as call from "../../call/call.action";
import * as messageAction from "../../message/message.action";
import { IMessage } from "../message.interface";

interface IProps extends RouteComponentProps<{ conversation: string }> {
    dispatch?: any;
    isConversationReady: boolean;
    history: History;
    conversation?: IConversation;
    messages: IMessage[];
}

interface IState {
    error?: string;
    isPaging: boolean;
    selected: Set<string>;
}
class ChatContainer extends React.Component<IProps, IState> {
    public state: IState = {
        isPaging: false,
        selected: new Set(),
    };
    lastPosition = Infinity;
    originalTitle?: string;
    private hasFinishedMessage = false;

    public componentDidMount() {
        this.originalTitle = document.title;
        this.onReady();
    }

    public componentDidUpdate(prev: IProps) {
        if (this.props.match.params.conversation !== prev.match.params.conversation) {
            this.onReady();
        }
    }

    public componentWillUnmount() {
        if (this.originalTitle) {
            document.title = this.originalTitle;
        }
        this.setActiveConversation();
    }

    public async onReady() {
        if (!this.props.conversation) {
            const conversation = await this.loadConversation();
            if (conversation) {
                this.setActiveConversation(conversation._id);
            }
            return;
        }
        if (!this.props.conversation.isFetched) {
            this.loadConversation();
        }
        if (this.props.conversation.unreads?.length) {
            this.updateSeen(this.props.conversation);
        }
        sleep(500).then(() => {
            this.setActiveConversation(this.props.conversation!._id);
        });
    }

    public async loadConversation() {
        const id = this.props.match.params.conversation;
        try {
            return await this.props.dispatch(conversationAction.fetch(id));
        } catch (err: any) {
            this.setState({ error: err.message });
        }
    }

    public updateSeen(conversation: IConversation) {
        this.props.dispatch(messageAction.updateSeen(conversation));
    }

    public setActiveConversation(id?: string) {
        this.props.dispatch(conversationAction.setActive(id!));
        if (id) {
            this.props.dispatch(notificationAction.clearByRef(id));
        }
    }

    public handleBack = () => {
        this.props.history.push("/");
    };

    public handleSend = (message: string) => {
        if (this.props.conversation) {
            sendMessage(this.props.conversation, { text: message });
        }
    };

    public handleDeleteSelected = async () => {
        if (!confirm("Only your messages will be deleted, sure to continue?")) {
            return;
        }
        if (!this.props.conversation) {
            return;
        }
        this.props.dispatch(messageAction.removeAll(this.props.conversation._id, [...this.state.selected.keys()]));
        this.handleClearSelection();
    };

    public handleCopySelected = () => {
        let txt: string = "";
        for (const id of this.state.selected.keys()) {
            const message = this.props.conversation?.messages.find((m) => m._id === id);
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
    };

    handleClearSelection = () => {
        this.setState({
            selected: new Set(),
        });
    };

    handleSelectAll = () => {
        const d = new Set<string>();
        this.props.messages.forEach((m) => {
            if (m.type === "info") {
                return;
            }
            d.add(m._id!);
        });
        this.setState({ selected: d });
    };

    headerContent() {
        if (this.state.selected.size) {
            return (
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <IconButton style={{ color: "#fff" }} onClick={this.handleClearSelection}>
                        <CloseIcon />
                    </IconButton>
                    <span>{this.state.selected.size} Items</span>
                    <div>
                        <IconButton style={{ color: "#fff" }} onClick={this.handleDeleteSelected} title="Delete">
                            <DeleteIcon />
                        </IconButton>
                        <IconButton style={{ color: "#fff" }} onClick={this.handleCopySelected} title="Copy">
                            <CopyIcon />
                        </IconButton>
                        <IconButton style={{ color: "#fff" }} onClick={this.handleSelectAll} title="Select All">
                            <SelectAllIcon />
                        </IconButton>
                    </div>
                </div>
            );
        }
        const conversation = this.props.conversation!;
        if (conversation.isGroup) {
            return (
                <ButtonBase style={{ display: "block", padding: 8, borderRadius: 3 }} component="div" onClick={this.handleDetail}>
                    <div>
                        <strong>{conversation.name || "No name"}</strong>
                    </div>
                    <div style={{ fontSize: "0.9em" }}>{conversation.typing && <Wait>{conversation.typing}</Wait>}</div>
                </ButtonBase>
            );
        }
        const user = this.props.conversation?.user;
        if (!user) {
            return null;
        }
        return (
            <ButtonBase style={{ display: "block", padding: 8, borderRadius: 3 }} component="div" onClick={this.handleDetail}>
                <div>
                    <strong>{user.name}</strong>
                </div>
                <div style={{ fontSize: "0.9em" }}>
                    {conversation.typing ? (
                        <Wait>{conversation.typing}</Wait>
                    ) : user.isOnline ? (
                        "online"
                    ) : (
                        <span>
                            Last seen&nbsp;
                            <Time value={user.lastSeen} />
                        </span>
                    )}
                </div>
            </ButtonBase>
        );
    }

    public handleDetail = () => {
        this.props.history.push(`/${this.props.conversation?._id}/details`);
    };

    public handleSelect = (id: string, isSelected: boolean) => {
        if (!isSelected) {
            const d = new Set(this.state.selected);
            d.delete(id);
            this.setState({
                selected: d,
            });
        } else {
            const d = new Set(this.state.selected);
            d.add(id);
            this.setState({
                selected: d,
            });
        }
    };

    public handleScroll = async (e: any) => {
        if (this.state.isPaging) {
            return;
        }
        const scrollHeight = e.target.scrollHeight - e.target.clientHeight;
        const pos = Math.floor((scrollHeight + e.target.scrollTop) / 10);
        if (this.lastPosition === pos || pos > 0) {
            this.lastPosition = pos;
            return;
        }
        this.lastPosition = pos;
        this.setState({ isPaging: true });
        await this.props.dispatch(messageAction.fetchNextMessages(this.props.conversation!));
        this.setState({ isPaging: false });
    };

    handleCall = () => {
        call.make(this.props.conversation?._id!);
    };

    public render() {
        if (this.state.error) {
            return (
                <App>
                    <Center>
                        <Alert style={{ textAlign: "left" }} severity="error">
                            <AlertTitle>Chat not found.</AlertTitle>
                            {this.state.error}
                        </Alert>
                    </Center>
                </App>
            );
        }
        if (!this.props.conversation || this.props.conversation.isFetching) {
            return (
                <App>
                    <Loading />
                </App>
            );
        }
        return (
            <App
                noControls={Boolean(this.state.selected.size)}
                header={this.headerContent()}
                onCall={this.props.conversation.isGroup ? undefined : this.handleCall}
            >
                <Chat
                    onSend={this.handleSend}
                    onScroll={this.handleScroll}
                    isPaging={this.state.isPaging}
                    selected={this.state.selected}
                    onSelect={this.handleSelect}
                    conversation={this.props.conversation}
                />
            </App>
        );
    }
}

const mapState = ({ conversation, message }: AppState, props: IProps) => ({
    conversation: conversation.data.find((c) => c._id === props.match.params.conversation),
    messages: message[props.match.params.conversation],
});

const mapDispatch = (dispatch: any) => ({
    dispatch,
});
export default connect(mapState, mapDispatch)(ChatContainer);
