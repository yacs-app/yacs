import React, { useState, useMemo } from "react";
import { IConversation } from "../types";
import Time from "../../../libs/Time";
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
import { toThumb, getUserColor } from "../../../libs/name";
import { useDispatch } from "react-redux";
import * as conversationAction from "../conversation.action";
import componentLoader from "../../../components/component-loader";
import { Wait, Badge } from "ui";
import Launcher from "./Launcher";
import { FixedSizeList } from "react-window";
import AutoSizer from "react-virtualized-auto-sizer";
import "../styles/conversation.scss";
import { IMessage } from "../../message/message.interface";
import { useSelector } from "../../store/hooks";
import { useConfirm } from "../../../components/dialog";

const HomePage = componentLoader(() => import("./Home"));

const styles: Record<string, React.CSSProperties> = {
    message: {
        display: "block",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        overflow: "hidden",
    },
};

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
                    paddingRight: 10,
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
    const confirm = useConfirm();

    const handleDelete = async () => {
        const message = conversation.isGroup
            ? "Are you sure to leave the conversation?"
            : "Conversation will be deleted along with messages from both ends, are you sure ?";
        if (!(await confirm(message))) {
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

interface IConversationProps {
    onSelect: (conversation: IConversation) => void;
    style?: React.CSSProperties;
    index: number;
    conversation: IConversation;
}
function getUser(conversation: IConversation) {
    if (conversation.isGroup) {
        return { _id: conversation._id, name: conversation.name, avatar: undefined };
    }
    if (conversation.user) {
        return conversation.user;
    }
    return {
        _id: "0000",
        name: "Not Connected",
        isOnline: false,
    };
}

const Conversation = ({ conversation, onSelect, style }: IConversationProps) => {
    const user = getUser(conversation);
    const color = getUserColor(user._id);
    const message = useMemo(() => renderMessage(conversation.messages, conversation.typing), [conversation]);
    const thumb = useMemo(() => toThumb(user), [user.name]);
    const primary = (
        <span
            style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingRight: 25,
            }}
        >
            {user.name}
            <Badge
                badgeContent={conversation.unreads?.length}
                color="error"
                anchorOrigin={{ horizontal: "left", vertical: "top" }}
            />
        </span>
    );

    return (
        <ListItem button onClick={() => onSelect(conversation)} style={{ height: "100%" }} ContainerProps={{ style }}>
            <ListItemAvatar>
                {user.isOnline ? (
                    <Badge
                        overlap="circular"
                        anchorOrigin={{
                            vertical: "bottom",
                            horizontal: "right",
                        }}
                        variant="dot"
                        color="success"
                    >
                        <Avatar src={user.avatar} style={{ backgroundColor: color }}>
                            {thumb}
                        </Avatar>
                    </Badge>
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

const ConversationMemo = React.memo<Omit<IConversationProps, "conversation">>(function ConversationIndex(props) {
    const conversation = useSelector((state) => state.conversation.data[props.index]);
    if (!conversation) {
        return null;
    }
    return <Conversation conversation={conversation} {...props} />;
});

interface IProps {
    conversations: IConversation[];
    onAdd: () => any;
    onSelect: (c: IConversation) => void;
    length: number;
}

// eslint-disable-next-line object-curly-newline
function ConversationList({ conversations, length, onAdd, onSelect }: IProps) {
    if (length === 0) {
        return (
            <>
                <HomePage />
                <Launcher onNewChat={onAdd} />
            </>
        );
    }
    return (
        <div className="conversations" style={{ paddingTop: 8 }}>
            <AutoSizer>
                {({ width, height }) => (
                    <List disablePadding>
                        <FixedSizeList height={height} width={width} itemCount={conversations.length + 1} itemSize={84}>
                            {({ index, style }) => {
                                const c = conversations[index];
                                if (!c) {
                                    return null;
                                }
                                return <ConversationMemo style={style} index={index} onSelect={onSelect} key={c._id} />;
                            }}
                        </FixedSizeList>
                    </List>
                )}
            </AutoSizer>
            <div style={{ height: 60 }}>
                <Launcher onNewChat={onAdd} />
            </div>
        </div>
    );
}

export default ConversationList;
