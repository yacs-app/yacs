/* eslint-disable react/no-access-state-in-setstate */
/* eslint-disable no-nested-ternary */
/* eslint-disable no-unused-expressions */
/* eslint-disable react/sort-comp */
/* eslint-disable import/no-extraneous-dependencies */

import React from "react";
import { connect } from "react-redux";
import { RouteComponentProps } from "react-router-dom";
import Chat from "../components/Chat";
import { sendMessage } from "../store/conversation/action";
import { History } from "history";
import { IConversation } from "../store/conversation/types";
import { AppState } from "../store";
import * as conversationAction from "../store/conversation/action";
import * as notificationAction from "../store/notification/action";
import { IUser } from "../store/user/types";
import Time from "../libs/Time";
import App from "../components/layouts/App";
import Wait from "../components/Wait";
import Loading, { Center } from "../components/Loading";
import Alert from "@material-ui/lab/Alert";
import IconButton from "@material-ui/core/IconButton";
import CloseIcon from "@material-ui/icons/Close";
import DeleteIcon from "@material-ui/icons/Delete";
import CopyIcon from "@material-ui/icons/FileCopy";
import SelectAllIcon from "@material-ui/icons/SelectAll";
import AlertTitle from "@material-ui/lab/AlertTitle";
import ButtonBase from "@material-ui/core/ButtonBase";
import { sleep } from "../libs/timer";
import * as call from "../store/call/action";

interface IProps extends RouteComponentProps<{ conversation: string }> {
    dispatch?: any;
    isConversationReady: boolean;
    history: History;
    conversation?: IConversation;
}

interface IState {
    error?: string;
    isPaging: boolean;
    selected: Map<string, boolean>;
}
class ChatContainer extends React.Component<IProps, IState> {
    public state: IState = {
        isPaging: false,
        selected: new Map(),
    };

    originalTitle?: string;

    private hasFinishedMessage = false;

    public componentDidMount() {
        this.originalTitle = document.title;
        this.onReady();
    }

    public componentDidUpdate(prev: IProps) {
        if (
            this.props.match.params.conversation
            !== prev.match.params.conversation
        ) {
            this.onReady();
        }
    }

    public componentWillUnmount() {
        if (this.originalTitle) {
            document.title = this.originalTitle;
        }
        console.log("unmounting");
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
        } catch (err) {
            this.setState({ error: err.response?.data ?? err.message });
        }
    }

    public updateSeen(conversation: IConversation) {
        this.props.dispatch(conversationAction.updateSeen(conversation));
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
            this.props.dispatch(sendMessage(this.props.conversation, message));
        }
    };

    public handleDeleteSelected = async () => {
        if (!confirm("Only your messages will be deleted, sure to continue?")) {
            return;
        }
        if (!this.props.conversation) {
            return;
        }
        this.props.dispatch(
            conversationAction.removeMessages(
                this.props.conversation._id,
                this.state.selected
            )
        );
        this.handleClearSelection();
    };

    public handleCopySelected = () => {
        let txt: string = "";
        for (const id of this.state.selected.keys()) {
            const message = this.props.conversation?.messages.find(
                (m) => m._id === id
            );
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
            selected: new Map(),
        });
    };

    handleSelectAll = () => {
        const d: Map<string, boolean> = new Map();
        this.props.conversation?.messages.forEach((m) => {
            if (m.type === "info") {
                return;
            }
            d.set(m._id!, true);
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
                    <IconButton
                        style={{ color: "#fff" }}
                        onClick={this.handleClearSelection}
                    >
                        <CloseIcon />
                    </IconButton>
                    <span>
                        {this.state.selected.size}
                        {' '}
                        Items
                    </span>
                    <div>
                        <IconButton
                            style={{ color: "#fff" }}
                            onClick={this.handleDeleteSelected}
                            title="Delete"
                        >
                            <DeleteIcon />
                        </IconButton>
                        <IconButton
                            style={{ color: "#fff" }}
                            onClick={this.handleCopySelected}
                            title="Copy"
                        >
                            <CopyIcon />
                        </IconButton>
                        <IconButton
                            style={{ color: "#fff" }}
                            onClick={this.handleSelectAll}
                            title="Select All"
                        >
                            <SelectAllIcon />
                        </IconButton>
                    </div>
                </div>
            );
        }
        const conversation = this.props.conversation!;
        if (conversation.isGroup) {
            return (
                <ButtonBase
                    style={{ display: "block", padding: 8, borderRadius: 3 }}
                    component="div"
                    onClick={this.handleDetail}
                >
                    <div>
                        <strong>{conversation.name || "No name"}</strong>
                    </div>
                    <div style={{ fontSize: "0.9em" }}>
                        {conversation.typing && (
                            <Wait>{conversation.typing}</Wait>
                        )}
                    </div>
                </ButtonBase>
            );
        }
        const user = this.props.conversation?.user;
        if (!user) {
            return null;
        }
        return (
            <ButtonBase
                style={{ display: "block", padding: 8, borderRadius: 3 }}
                component="div"
                onClick={this.handleDetail}
            >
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
                            last seen&nbsp;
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
            const d = new Map(this.state.selected);
            d.delete(id);
            this.setState({
                selected: d,
            });
        } else {
            const d = new Map(this.state.selected);
            d.set(id, true);
            this.setState({
                selected: d,
            });
        }
    };

    public handleScroll = async (e: any) => {
        if (this.hasFinishedMessage) {
            return;
        }
        if (this.state.isPaging) {
            return;
        }
        if (e.target.scrollTop > 5) {
            return;
        }
        this.setState({ isPaging: true });
        const updated = await this.props.dispatch(
            conversationAction.fetchNextMessages(this.props.conversation!)
        );
        if (updated.length < 20) {
            this.hasFinishedMessage = true;
        }
        this.setState({ isPaging: false });
    };

    handleCall = () => {
        call.make(this.props.conversation?._id!);
    }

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
                className="page-chat"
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

const mapState = ({ conversation }: AppState, props: IProps) => ({
    conversation: conversation.data.find((c) => c._id === props.match.params.conversation),
});

const mapDispatch = (dispatch: any) => ({
    dispatch,
});
export default connect(mapState, mapDispatch)(ChatContainer);
