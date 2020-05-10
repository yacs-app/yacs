import React, { useState, useMemo } from "react";
import "./conversation.scss";
import { IUser } from "../store/user/types";
import { IConversation, IMessage } from "../store/conversation/types";
import Time from "../libs/Time";
import Icon from "./Icon";
import styled from "styled-components";
import Fab from "@material-ui/core/Fab";
import Menu from "@material-ui/core/Menu";
import MenuItem from "@material-ui/core/MenuItem";
import IconButton from "@material-ui/core/IconButton";
import AddIcon from "@material-ui/icons/Add";
import Progress from "@material-ui/core/CircularProgress";
import MoreVertIcon from "@material-ui/icons/MoreVert";
import { List, ListItem, ListItemText, ListItemSecondaryAction, ListItemAvatar, Avatar, Badge } from "@material-ui/core";
import StyledBadge from "./StyleBadge";
import {toThumb, colors} from "./name"
import { useDispatch } from "react-redux";
import * as conversationAction from "../store/conversation/action";
import Loading from "./Loading";
import Home from "./Home";
import { truncate } from "../libs/string";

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

const renderMessage = (messages: IMessage[]) => {
    if (!messages.length) {
        return "No messages";
    }
    const message = messages[0];
    return (
        <span style={{ wordBreak: "break-word" }}>
            <div>{truncate(message.text, 40)}</div>
            <div style={{textAlign: "right", fontSize: "0.85em", paddingRight: 10, fontWeight: "bold"}}><Time value={message.createdAt} /></div>
        </span>
    );
}

const ConversationAction = ({conversation}: {conversation: IConversation}) => {
    const [ el, setEl ] = useState<any>(null);
    const dispatch = useDispatch();
    
    const handleDelete = () => {
        dispatch(conversationAction.remove(conversation));
    }
    
    return (
        <>
            <Menu open={Boolean(el)} anchorEl={el} onClose={() =>setEl(null)}>
                <MenuItem onClick={handleDelete}>Delete</MenuItem>
            </Menu>
                <IconButton onClick={e => setEl(e.target)}>
                    <Badge badgeContent={conversation.unreads?.length} color="secondary" anchorOrigin={{horizontal: "left",vertical: "top"}}>
                            <MoreVertIcon />
                    </Badge>
                </IconButton>
        </>
    )
}

const Conversation = ({ conversation, onSelect }: IConversationProps) => {
    const user = conversation.user || { _id: "0000", name: "Unnamed", isOnline: false };
    const color = useMemo(() => '#' + colors[parseInt(user._id[user._id.length - 1], 16)], [ user._id ]);
    const message = useMemo(() => renderMessage(conversation.messages), [ conversation ]);
    const secondary = (
        <span className="conversation-message">{message}</span>
    );

    console.log("rendering conversation", conversation._id);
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
                <Avatar style={{backgroundColor: color}}>{toThumb(user)}</Avatar>
            </StyledBadge> : <Avatar style={{backgroundColor: color}}>{toThumb(user)}</Avatar>
            }
            
            </ListItemAvatar>
            <ListItemText
                primary={user.name}
                secondary={secondary}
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
}

export default function ConversationList ({ conversations, onAdd, onSelect, isLoading }: IProps) {
    return (
        <Loading loading={isLoading}>
            {conversations.length === 0 ? <>
                <Home />
                <CreateConversationButton onClick={onAdd} />
            </> : (
                <div className="conversations">
                    <List>
                        {conversations.map((conversation) => <ConversationMemo
                            onSelect={() => onSelect(conversation)}
                            key={conversation._id}
                            conversation={conversation} />)
                    }</List>
                    <div style={{height: 120}}> 
                        <CreateConversationButton onClick={onAdd} />
                    </div>
                </div>
            )}
        </Loading>
    );
}
