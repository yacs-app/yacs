import React, { useState, useMemo, useEffect } from "react";
import "./conversation.scss";
import { IConversation, IMessage } from "../store/conversation/types";
import Time from "../libs/Time";
import Fab from "@material-ui/core/Fab";
import Menu from "@material-ui/core/Menu";
import MenuItem from "@material-ui/core/MenuItem";
import IconButton from "@material-ui/core/IconButton";
import AddIcon from "@material-ui/icons/Add";
import Progress from "@material-ui/core/CircularProgress";
import MoreVertIcon from "@material-ui/icons/MoreVert";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemText from "@material-ui/core/ListItemText";
import ListItemSecondaryAction from "@material-ui/core/ListItemSecondaryAction";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import Avatar from "@material-ui/core/Avatar";
import Badge from "@material-ui/core/Badge";
import StyledBadge from "./StyleBadge";
import { toThumb, colors } from "./name"
import { useDispatch } from "react-redux";
import * as conversationAction from "../store/conversation/action";
import Loading from "./Loading";
import componentLoader from "./component-loader";
import Wait from "./Wait";

const HomePage = componentLoader(() => import("./Home"));

const styles: Record<string, React.CSSProperties> = {
    message: {
        display: "block",
        textOverflow: "ellipsis",
        whiteSpace: 'nowrap',
        overflow: "hidden"
    }
}


interface IConversationProps {
    conversation: IConversation;
    onSelect: () => void;
}

const CreateConversationButton = (props: any) => {
    const [ loading, setLoader ] = useState(false);
    const handleAdd = async () => {
        setLoader(true);
        await props.onClick();
        setLoader(false);
    }
    return (
        <Fab className="btn-create-conversation" color="primary" aria-label="add" onClick={handleAdd}>
            { loading ? <Progress size={20} style={{color:"#fff"}} thickness={5} /> : <AddIcon /> }
        </Fab>
    )
};

const renderMessage = (messages: IMessage[], typing: false | string) => {
    if (!messages.length) {
        return "No messages";
    }
    const message = messages[0];
    return (
        <>
            <span style={styles.message}>{message.text}</span>
            <span className="row space-between" style={{textAlign: "right", flexDirection:"row-reverse", fontSize: "0.85em", paddingRight: 10}}>
                <Time style={{fontWeight: "bold"}} value={message.createdAt} />
                { typing && <Wait style={{color: "green"}}>{typing}</Wait> }
            </span>
        </>
    );
}

const ConversationAction = ({ conversation }: { conversation: IConversation }) => {
    const [ el, setEl ] = useState<any>(null);
    const dispatch = useDispatch();
    
    const handleDelete = () => {
        if (!confirm("Conversation will be deleted along with messages from both ends, are you sure ?")) {
            return;
        }
        dispatch(conversationAction.remove(conversation));
    }
    
    return (
        <>
            <Menu open={Boolean(el)} anchorEl={el} onClose={() =>setEl(null)}>
                <MenuItem onClick={handleDelete}>Delete</MenuItem>
            </Menu>
                <IconButton onClick={e => setEl(e.target)}>
                    
                    <MoreVertIcon />
                </IconButton>
        </>
    )
}

const Conversation = ({ conversation, onSelect }: IConversationProps) => {
    const user = conversation.isGroup
        ? { _id: conversation._id, name: conversation.name }
        : (conversation.user || { _id: "0000", name: "Not Connected", isOnline: false });
    const color = useMemo(() => '#' + colors[parseInt(user._id[user._id.length - 1], 16)], [ user._id ]);
    const message = useMemo(() => renderMessage(conversation.messages, conversation.typing), [ conversation ]);
    const thumb = useMemo(() => toThumb(user), [user.name]);
    const primary = (
        <span style={{display: "flex", justifyContent: "space-between", alignItems: "center", paddingRight: 25}}>
            {user.name}
            <Badge badgeContent={conversation.unreads?.length} color="secondary" anchorOrigin={{horizontal: "left",vertical: "top"}}>
            </Badge>
        </span>
    )

    return (
        <ListItem button onClick={onSelect}>
            <ListItemAvatar>
                {user.isOnline ? <StyledBadge
                overlap="circle"
                anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'right',
                }}
                variant="dot"
            >
                <Avatar style={{backgroundColor: color}}>{thumb}</Avatar>
                </StyledBadge> : <Avatar style={{backgroundColor: color}}>{thumb}</Avatar>
            }
            
            </ListItemAvatar>
            <ListItemText
                primary={primary}
                secondary={message}
            />
            <ListItemSecondaryAction>
                <ConversationAction conversation={conversation} />
            </ListItemSecondaryAction>
        </ListItem>
    );
}

const ConversationMemo = React.memo(Conversation, (prev: any, next: any) => {
    return prev.conversation === next.conversation;
});

interface IProps {
    conversations: IConversation[];
    isLoading: boolean;
    onAdd: (evt: React.MouseEvent) => void;
    onSelect: (c: IConversation) => void;
    length: number;
}

export default function ConversationList ({ conversations, length, onAdd, onSelect, isLoading }: IProps) {
    if (isLoading) {
        return (
           <Loading />
        );
    }

    if (length === 0) {
        return (
            <>
                <HomePage />
                <CreateConversationButton onClick={onAdd} />
            </>
        );
    }

    return (
        <div className="conversations">
            <List>
                {conversations.map((conversation) => <ConversationMemo
                    onSelect={() => onSelect(conversation)}
                    key={conversation._id}
                    conversation={conversation} />)
            }</List>
            <div style={{ height: 60 }}> 
                <CreateConversationButton onClick={onAdd} />
            </div>
        </div>
    );
}
