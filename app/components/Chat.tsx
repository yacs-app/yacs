import React, { useState } from "react";
import Composer, {focusInput} from "./Composer";
import "./chat.scss";
import { IMessage, IConversation } from "../store/conversation/types";
import { IUser } from "../store/user/types";
import * as conversationAction from "../store/conversation/action";
import Time from "../libs/Time";
import { SwipeableListItem } from "@sandstreamdev/react-swipeable-list";
import ExpandMoreIcon from '@material-ui/icons/ExpandMore';
import { IconButton, Menu, MenuItem, CircularProgress } from "@material-ui/core";
import ShareIcon from "@material-ui/icons/Share";
import styled from "styled-components";
import "./message-swipeable.scss";
import ReplyIcon from "@material-ui/icons/Reply";

import documentCopy from "../libs/documentCopy";
import { useDispatch } from "react-redux";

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

interface IMessageOptionProps {
    message: IMessage;
    onEdit(message: IMessage): void;
    onDelete(message: IMessage): void;
    onReply(message: IMessage): void;
}

const MessageFooter = styled.div`
    font-size: 0.8em;
    color: rgba(0,0,0,.5);
    font-weight: bold;
`;

const ParentMessage = styled.div`
    padding: 10px;
    box-shadow: inset 0px 0px 5px #00000069;
    border-radius: 5px;
    border-top: 3px solid teal;
    margin-bottom: 10px;
`;


const handleFocusMessage = (id?: string) => {
    const el = document.getElementById(id!);
    if (!el) { return; }
    el.scrollIntoView({
        behavior: "smooth"
    })
    el.classList.add("highlight");
    setTimeout(() => {
        el.classList.remove("highlight");
    }, 1000);
}

const Message = ({message}: IMessageProps) => {
    const dispatch = useDispatch();
    const handleReply = () => {
        dispatch(conversationAction.addReply(message));
        focusInput();
    }

    return (
        <SwipeableListItem
            threshold={0.1}
            scrollStartThreshold={100}
            swipeRight={{
            content: <div>Reply <ReplyIcon /></div>,
            action: (handleReply)
        }}
        >
            <div id={message.key} className={`${message.type || 'text'} chat-message-item ${message.isAuthor ? "is-author" : ""}`}>
                <div className="chat-message-text">
                    {message.parent && <ParentMessage onClick={() => handleFocusMessage(message.parent?._id)}>{message.parent.text}</ParentMessage>}
                    {message.text}
                </div>
                <MessageFooter>
                    <Time value={message.createdAt} />{" "}
                    <MessageStatus message={message} />
                </MessageFooter>
            </div>
        </SwipeableListItem>
    );
}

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
            { messages.map((message) => <Message key={message.key} message={message} /> ) }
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
        <div className="chat-footer"><Composer conversation={conversation} isTyping={conversation.isTyping} onSend={onSend} /></div>
    </div>
);
