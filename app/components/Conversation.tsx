import React, {useState} from "react";
import "./conversation.scss";
import Thumbnail from "./Thumbnail";
import { IUser } from "../store/user/types";
import { IConversation } from "../store/conversation/types";
import Time from "../libs/Time";
import Icon from "./Icon";
import styled from "styled-components";
import Fab from "@material-ui/core/Fab";
import Menu from "@material-ui/core/Menu";
import MenuItem from "@material-ui/core/MenuItem";
import IconButton from "@material-ui/core/IconButton";
import AddIcon from "@material-ui/icons/Add";
import MoreVertIcon from "@material-ui/icons/MoreVert";
import {List, ListItem, ListItemText, ListItemSecondaryAction, ListItemAvatar, Avatar} from "@material-ui/core";

interface IConversationProps {
    conversation: IConversation;
    onSelect: () => void;
}

const CreateConversationButton = (props: any) => (
    <Fab className="btn-create-conversation" color="primary" aria-label="add" onClick={props.onClick}>
        <AddIcon />
    </Fab>
);

const Conversation = ({conversation, onSelect}: IConversationProps) => {
    
    const secondary = (
        <>
            <div className="conversation-user">
                {conversation.user && <div><small>{conversation.user.isOnline ? 'Online' : <Time value={conversation.user.lastSeen} />}</small></div>}
            </div>
            <div className="conversation-message">
                {conversation.messages.length > 0 ? conversation.messages[0].text : "No Message"}
            </div>
        </>
    )
    return (
        <ListItem button onClick={onSelect}>
            <ListItemAvatar>
                <Avatar>Ad</Avatar>
            </ListItemAvatar>
            <ListItemText
                primary={conversation.user ? conversation.user.name : "Waiting for accept..."}
                secondary={secondary}
            />
            <ListItemSecondaryAction>
                <IconButton><MoreVertIcon /></IconButton>
            </ListItemSecondaryAction>
        </ListItem>
    );
}
interface IProps {
    conversations: IConversation[];
    onAdd: (evt: React.MouseEvent) => void;
    onSelect: (c: IConversation) => void;
}

const BtnMenu = styled.a`
    padding: 10px;
    padding-left: 0;
    cursor: pointer;
`;

export default ({conversations, onAdd, onSelect}: IProps) => {
    return (
        <div className="conversations">
            <List>{conversations.map((conversation) => <Conversation
                onSelect={() => onSelect(conversation)}
                key={conversation._id}
                conversation={conversation} />)}</List>
            <CreateConversationButton onClick={onAdd} />
        </div>
    );
}
