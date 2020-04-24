import React, { useState } from "react";
import Composer, {focusInput} from "./Composer";
import "./chat.scss";
import { IMessage, IConversation, MessageStatus } from "../store/conversation/types";
import { IUser } from "../store/user/types";
import * as conversationAction from "../store/conversation/action";
import Time from "../libs/Time";
import { SwipeableListItem } from "@sandstreamdev/react-swipeable-list";
import {TransitionGroup, CSSTransition} from 'react-transition-group';
import styled from "styled-components";
import "./message-swipeable.scss";
import ReplyIcon from "@material-ui/icons/Reply";
import Dialog from "@material-ui/core/Dialog";

import { useDispatch } from "react-redux";
import Loading from "./Loading";
import Welcome from "./chat/Welcome";
import { IconButton } from "@material-ui/core";
import IconClose from "@material-ui/icons/Close";


interface IMessageProps {
    message: IMessage;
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
    border-radius: 5px;
    border-left: 2px solid teal;
    background: #2b151512;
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

const MessageContent = ({message}: {message: IMessage}) => {
    const [ open, setOpen ] = useState(false);
    const handleOpen = () => {
        if (message.status === MessageStatus.SENDING) {
            return;
        }
        setOpen(true);
    }
    if (message.type === "image") {
        return (
            <div>
                <img onClick={handleOpen} src={message.thumb} />
                <Dialog open={open} fullScreen onClose={() => setOpen(false)}>
                    <div style={{display: "flex", flex: 1, alignItems: "center", justifyContent: "center"}}> 
                    <IconButton onClick={() => setOpen(false)} style={{position: "fixed", top: 20, right: 20}}><IconClose /></IconButton>
                        <img style={{maxWidth: "100%"}} src={message.file} />
                    </div>
                </Dialog>
            </div>
        ) 
    }
    return (
        <div>{message.text}</div> 
    )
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
            <div id={message._id} className={`${message.type || 'text'} chat-message-item ${message.isAuthor ? "is-author" : ""}`}>
                <div className="chat-message-text">
                    {message.parent && <ParentMessage onClick={() => handleFocusMessage(message.parent?._id)}>{message.parent.text}</ParentMessage>}
                    <MessageContent message={message} />
                </div>
                <MessageFooter>
                    <Time value={message.createdAt} />
                    { message.isAuthor && message.label && <span>{" "}{message.label}</span> }
                </MessageFooter>
            </div>
        </SwipeableListItem>
    );
}



interface IMessageListProps {
    messages: IMessage[];
    conversation: IConversation;
}

const MessageList = ({messages, conversation}: IMessageListProps) => {
    if (conversation.isFetching) {
        return (
            <Loading />
        )
    }
    
    return (
        <TransitionGroup className="chat-message">
        {messages.map((message) => (
            <CSSTransition timeout={300} classNames="tr-message" key={message.key}><Message key={message.key} message={message} /></CSSTransition>
        ))}</TransitionGroup>
    );
};

interface IProps {
    onSend: (message: string) => void;
    onBack: any;
    conversation: IConversation;
    onUserDetail: (user: IUser) => void;
}


export default ({ onSend, conversation }: IProps) => {
    if (!conversation.user) {
        return (
            <Welcome conversation={conversation} />
        )
    }
    return (<div className="chat">
        <MessageList conversation={conversation} messages={conversation.messages} />
        <div className="chat-footer"><Composer conversation={conversation} isTyping={conversation.isTyping} onSend={onSend} /></div>
    </div>
)
};
