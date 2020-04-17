import React, { useState } from "react";
import Composer, {focusInput} from "./Composer";
import "./chat.scss";
import { IMessage, IConversation } from "../store/conversation/types";
import { IUser } from "../store/user/types";
import Time from "../libs/Time";

import ExpandMoreIcon from '@material-ui/icons/ExpandMore';
import { IconButton, Menu, MenuItem, CircularProgress } from "@material-ui/core";
import ShareIcon from "@material-ui/icons/Share";
import styled from "styled-components";
import documentCopy from "../libs/documentCopy";
interface IMessageProps {
    message: IMessage;
}

const MessageStatus = ({message}: {message: IMessage}) => {
    if (message.type === "info") {
        return null;
    }
    if (!message.isAuthor) {
        return null;
    }
    if (message.sending) {
        return <span>sending</span>;
    }
    return <span>sent</span>;
}

const Action = styled.span`

`;
interface IMessageOptionProps {
    message: IMessage;
    onEdit(message: IMessage): void;
    onDelete(message: IMessage): void;
    onReply(message: IMessage): void;
}
const MessageOption = (props: IMessageOptionProps) => {
    if (props.message.type === "info") {
        return null;
    }
    const [ anchor, setAnchor ] = useState<any>(null);
    const handleEdit = (key: any) => {
        focusInput();
        setAnchor(null);
    }
    
    const handleReply = () => {
        setAnchor(null);
        focusInput();
    }
    
    const handleDelete = () => {
        focusInput();
        setAnchor(null);
    }
    
    const handleOpen = (e: any) => {
        setAnchor(e.target);
        setTimeout(() => {
            focusInput()
        }, 2);
    }
    
    const handleClose = () => {
        setAnchor(null);
        focusInput();
    }
    return (
        <Action>
            <Menu
                open={Boolean(anchor)} anchorEl={anchor} onClose={handleClose}>
                    <MenuItem onClick={handleReply}>Reply</MenuItem>
                    <MenuItem onClick={handleEdit}>Edit</MenuItem>
                    <MenuItem onClick={handleDelete}>Delete</MenuItem>
            </Menu>
            <IconButton size="small" onClick={handleOpen}>
                <ExpandMoreIcon />
            </IconButton>
        </Action>
    )
}

const MessageFooter = styled.div`
    font-size: 0.8em;
    color: rgba(0,0,0,.5);
    font-weight: bold;
`;

const Message = ({message}: IMessageProps) => (
    <div className={`${message.type || 'text'} chat-message-item ${message.isAuthor ? "is-author" : ""}`}>
        <div className="chat-message-text">{message.text}</div>
        <MessageFooter>
            <Time value={message.createdAt} />{" "}
            <MessageStatus message={message} />
            <MessageOption message={message} onEdit={(m) => {}} onDelete={m => {}} onReply={m => {}} />
        </MessageFooter>
    </div>
);




const Center = styled.div`
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
    text-align: center;
`;

const EmptyConversation = ({conversation}: {conversation: IConversation}) => {
    const url = document.location.href;
    const handleCopy = (e: any) => {
        documentCopy(e.target);
        e.target.click();
    }
    
    const share = "share" in navigator;
    const handleShare = async () => {
        const shareData = {
            title: "Conversation",
            text: "Let's chat",
            url
        }
        await (navigator as any).share(shareData)
    }
    
    return (
        <Center>
            <div style={{maxWidth: '80%',textAlign: 'center'}}>
                <p>
                    Please share this link to your friend, if he opens you should be able to talk to him.
                </p>
                <span style={{wordWrap: "break-word"}} onClick={handleCopy}>{url}</span>
                { share && <div>
                    <IconButton onClick={handleShare} size="small"><ShareIcon /></IconButton>
                </div> }
            </div>
        </Center>
    )
}

interface IMessageListProps {
    messages: IMessage[];
    conversation: IConversation;
}

const MessageList = ({messages, conversation}: IMessageListProps) => {
    if (!conversation.user) {
       return (
           <EmptyConversation conversation={conversation} />
       )
    }
    if (conversation.isFetching) {
        return (
            <Center>
                <CircularProgress />
            </Center>
        )
    }
    
    return (
        <div className="chat-message">
            { messages.map((message) => <Message key={message.key} message={message} /> )}
        </div>
    )  
};

interface IProps {
    onSend: (message: string) => void;
    onBack: any;
    conversation: IConversation;
    onUserDetail: (user: IUser) => void;
}


export default ({ onSend, conversation }: IProps) => (
    <div className="chat">
        <MessageList conversation={conversation} messages={conversation.messages} />
        <div className="chat-footer"><Composer isTyping={conversation.isTyping} onSend={onSend} /></div>
    </div>
);
