import React, { useState, useMemo } from "react";
import "./conversation.scss";
import { IConversation, IMessage } from "../store/conversation/types";
import Time from "../libs/Time";
import Menu from "@material-ui/core/Menu";
import MenuItem from "@material-ui/core/MenuItem";
import IconButton from "@material-ui/core/IconButton";
import MoreVertIcon from "@material-ui/icons/MoreVert";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemText from "@material-ui/core/ListItemText";
import ListItemSecondaryAction from "@material-ui/core/ListItemSecondaryAction";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import Avatar from "@material-ui/core/Avatar";
import Badge from "@material-ui/core/Badge";
import StyledBadge from "./StyleBadge";
import { toThumb, colors, getUserColor } from "./name";
import { useDispatch, connect } from "react-redux";
import * as conversationAction from "../store/conversation/action";
import Loading from "./Loading";
import componentLoader from "./component-loader";
import Wait from "./Wait";
import Launcher from "./conversation/Launcher";
import { AppState } from "../store";
import { IDownload } from "../store/download/type";
import DownloadListItem from "./conversation/DownloadListItem";

const HomePage = componentLoader(() => import("./Home"));

const styles: Record<string, React.CSSProperties> = {
    message: {
        display: "block",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        overflow: "hidden"
    }
};

interface IConversationProps {
    conversation: IConversation;
    onSelect: () => void;
}

const renderMessage = (messages: IMessage[], typing: false | string) => {
    if (!messages.length) {
        return "No messages";
    }
    const message = messages[0];
    return (
        <>
            <span style={styles.message}>{message.text}</span>
            <span
                className="row space-between"
                style={{
                    textAlign: "right",
                    flexDirection: "row-reverse",
                    fontSize: "0.85em",
                    paddingRight: 10
                }}
            >
                <Time style={{ fontWeight: "bold" }} value={message.createdAt} />
                {typing && <Wait style={{ color: "green" }}>{typing}</Wait>}
            </span>
        </>
    );
};

const ConversationAction = ({ conversation }: { conversation: IConversation }) => {
    const [el, setEl] = useState<any>(null);
    const dispatch = useDispatch();

    const handleDelete = () => {
        const message = conversation.isGroup
            ? "Are you sure to leave the conversation?"
            : "Conversation will be deleted along with messages from both ends, are you sure ?";
        if (!confirm(message)) {
            return;
        }
        dispatch(conversationAction.remove(conversation));
    };

    return (
        <>
            <Menu open={Boolean(el)} anchorEl={el} onClose={() => setEl(null)}>
                <MenuItem onClick={handleDelete}>{conversation.isGroup ? "Leave" : "Delete"}</MenuItem>
            </Menu>
            <IconButton onClick={(e) => setEl(e.target)}>
                <MoreVertIcon />
            </IconButton>
        </>
    );
};

const Conversation = ({ conversation, onSelect }: IConversationProps) => {
    const user = conversation.isGroup
        ? { _id: conversation._id, name: conversation.name, avatar: undefined }
        : conversation.user || {
            _id: "0000",
            name: "Not Connected",
            isOnline: false
        };
    const color = getUserColor(user._id);
    const message = useMemo(() => renderMessage(conversation.messages, conversation.typing), [conversation]);
    const thumb = useMemo(() => toThumb(user), [user.name]);
    const primary = (
        <span
            style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingRight: 25
            }}
        >
            {user.name}
            <Badge
                badgeContent={conversation.unreads?.length}
                color="secondary"
                anchorOrigin={{ horizontal: "left", vertical: "top" }}
            />
        </span>
    );

    return (
        <ListItem button onClick={onSelect}>
            <ListItemAvatar>
                {user.isOnline ? (
                    <StyledBadge
                        overlap="circle"
                        anchorOrigin={{
                            vertical: "bottom",
                            horizontal: "right"
                        }}
                        variant="dot"
                    >
                        <Avatar src={user.avatar} style={{ backgroundColor: color }}>
                            {thumb}
                        </Avatar>
                    </StyledBadge>
                ) : (
                    <Avatar src={user.avatar} style={{ backgroundColor: color }}>
                        {thumb}
                    </Avatar>
                )}
            </ListItemAvatar>
            <ListItemText primary={primary} secondary={message} />
            <ListItemSecondaryAction>
                <ConversationAction conversation={conversation} />
            </ListItemSecondaryAction>
        </ListItem>
    );
};

const ConversationMemo = React.memo(Conversation, (prev: any, next: any) => prev.conversation === next.conversation);

interface IProps {
    conversations: IConversation[];
    isLoading: boolean;
    onAdd: () => any;
    onSelect: (c: IConversation) => void;
    length: number;
    downloads: IDownload[];
}

// eslint-disable-next-line object-curly-newline
function ConversationList({ conversations, length, onAdd, onSelect, isLoading, downloads }: IProps) {
    if (isLoading) {
        return <Loading />;
    }

    if (length === 0) {
        return (
            <>
                <HomePage />
                <Launcher onNewChat={onAdd} />
            </>
        );
    }

    return (
        <div className="conversations">
            <List>
                {downloads.map((d) => (
                    <DownloadListItem download={d} />
                ))}
                {conversations.map((conversation) => (
                    <ConversationMemo
                        onSelect={() => onSelect(conversation)}
                        key={conversation._id}
                        conversation={conversation}
                    />
                ))}
            </List>
            <div style={{ height: 60 }}>
                <Launcher onNewChat={onAdd} />
            </div>
        </div>
    );
}

const mapState = ({ download }: AppState) => ({ downloads: download });
export default connect(mapState)(ConversationList);
