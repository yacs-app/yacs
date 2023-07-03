import React from "react";
import { connect } from "react-redux";
import { RouteComponentProps } from "react-router-dom";
import Chat from "./Chat";
import { sendMessage } from "../message.service";
import { History } from "history";
import { IConversation } from "../../conversation/types";
import { AppState } from "../../store";
import * as conversationAction from "../../conversation/conversation.action";
import * as notificationAction from "../../notification/notification.action";
import App from "../../layouts/App";
import { Wait, Center, IconButton, Alert, AlertTitle, ButtonBase, Time } from "ui";
import { Close as CloseIcon, Delete as DeleteIcon, FileCopy as CopyIcon, SelectAll as SelectAllIcon } from "ui/icons";

import { sleep } from "../../../libs/timer";
import * as call from "../../call/call.action";
import * as messageAction from "../message.action";
import { IMessage } from "../message.interface";
import { useConfirm } from "components/dialog";
import { useDispatch } from "src/store/hooks";

interface HeadingProps {
    selected: Set<string>;
    onClearSelection: () => void;
    conversation: IConversation;
    onCopySelection(): void;
    onSelectAll(): void;
    onDetail(): void;
}
function Heading({ selected, onClearSelection, onCopySelection, onSelectAll, onDetail, conversation }: HeadingProps) {
    const confirm = useConfirm();
    const dispatch = useDispatch();

    const handleDeleteSelected = async () => {
        confirm("Only your messages will be deleted, sure to continue?", async () => {
            await dispatch(messageAction.removeMessages(conversation._id, selected) as any);
            onClearSelection();
        });
    };

    if (selected.size) {
        return (
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                }}
            >
                <IconButton style={{ color: "#fff" }} onClick={onClearSelection}>
                    <CloseIcon />
                </IconButton>
                <span>{selected.size} Items</span>
                <div>
                    <IconButton style={{ color: "#fff" }} onClick={handleDeleteSelected} title="Delete">
                        <DeleteIcon />
                    </IconButton>
                    <IconButton style={{ color: "#fff" }} onClick={onCopySelection} title="Copy">
                        <CopyIcon />
                    </IconButton>
                    <IconButton style={{ color: "#fff" }} onClick={onSelectAll} title="Select All">
                        <SelectAllIcon />
                    </IconButton>
                </div>
            </div>
        );
    }
    if (conversation.isGroup) {
        return (
            <ButtonBase style={{ display: "block", padding: 8, borderRadius: 3 }} component="div" onClick={onDetail}>
                <div>
                    <strong>{conversation.name || "No name"}</strong>
                </div>
                <div style={{ fontSize: "0.9em" }}>{conversation.typing && <Wait>{conversation.typing}</Wait>}</div>
            </ButtonBase>
        );
    }
    const user = conversation.user;
    if (!user) {
        return null;
    }
    return (
        <ButtonBase style={{ display: "block", padding: 8, borderRadius: 3 }} component="div" onClick={onDetail}>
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

    private setActiveConversation(id?: string) {
        this.props.dispatch(conversationAction.setActive(id!));
        if (id) {
            this.props.dispatch(notificationAction.clearByRef(id));
        }
    }

    private handleSend = (message: string) => {
        if (this.props.conversation) {
            sendMessage(this.props.conversation, { text: message });
        }
    };

    private handleCopySelected = () => {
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

    private handleDetail = () => {
        this.props.history.push(`/${this.props.conversation?._id}/details`);
    };

    private handleSelect = (id: string, isSelected: boolean) => {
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

    private handleNext = async () => {
        this.setState({ isPaging: true });
        await this.props.dispatch(messageAction.fetchNextMessages(this.props.conversation!));
        this.setState({ isPaging: false });
    };

    handleCall = () => {
        call.make(this.props.conversation?._id!);
    };

    public render() {
        if (this.state.error || !this.props.conversation) {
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

        return (
            <App
                noControls={Boolean(this.state.selected.size)}
                header={
                    <Heading
                        onClearSelection={this.handleClearSelection}
                        onDetail={this.handleDetail}
                        conversation={this.props.conversation}
                        onCopySelection={this.handleCopySelected}
                        onSelectAll={this.handleSelectAll}
                        selected={this.state.selected}
                    />
                }
                onCall={this.props.conversation.isGroup ? undefined : this.handleCall}
            >
                <Chat
                    onSend={this.handleSend}
                    onNext={this.handleNext}
                    isPaging={this.state.isPaging}
                    selected={this.state.selected}
                    onSelect={this.handleSelect}
                    conversation={this.props.conversation}
                />
            </App>
        );
    }
}

const mapState = ({ conversation, message }: AppState, props: IProps) => {
    return {
        conversation: conversation.data.find((c) => c._id === props.match.params.conversation),
        messages: message[props.match.params.conversation] ?? [],
    };
};

const mapDispatch = (dispatch: any) => ({
    dispatch,
});
export default connect(mapState, mapDispatch)(ChatContainer);
