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
import DialogTitle from "@material-ui/core/DialogTitle";
import classnames from "classnames";

import { useDispatch } from "react-redux";
import Loading from "./Loading";
import Welcome from "./chat/Welcome";
import { IconButton } from "@material-ui/core";
import IconClose from "@material-ui/icons/Close";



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
                <Dialog fullWidth PaperProps={{style: {width: "100%",margin:0}}} open={open} onClose={() => setOpen(false)}>
                    <IconButton style={{background: "#00000055", color: "#fff", position: "fixed", top: 20, right: 20}} onClick={() => setOpen(false)}><IconClose /></IconButton>
                    <img style={{maxWidth: "100%"}} src={message.file} />
                </Dialog>
            </div>
        ) 
    }
    return (
        <div>{message.text}</div> 
    )
}

interface IMessageProps {
    message: IMessage;
    selected: Map<string, boolean>;
    onSelect:(id: string, is: boolean) => void;
}

const Message = ({message, selected, onSelect}: IMessageProps) => {
    const dispatch = useDispatch();
    const hasSelection = Boolean(selected.size);
    const isSelected = message._id && selected.has(message._id);
    const handleReply = () => {
        dispatch(conversationAction.addReply(message));
        focusInput();
    }
    
    const className = classnames(
        message.type || 'text',
        'chat-message-item',
        {
            'is-author': message.isAuthor,
            'selected': isSelected
        }
    );
    
    const handleSelect = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        onSelect(message._id!, !isSelected);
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
            <div
                style={{userSelect: "none"}}
                id={message._id}
                onDoubleClickCapture={handleSelect}
                onClick={hasSelection ? handleSelect : undefined}
                className={className}>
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
    selected: Map<string, boolean>;
    onSelect: (id: string, sel: boolean) => void;
}

const MessageList = ({messages, conversation, selected, onSelect}: IMessageListProps) => {
    if (conversation.isFetching) {
        return (
            <Loading />
        )
    }
    
    return (
        <TransitionGroup className="chat-message">
        {messages.map((message) => (
            <CSSTransition timeout={300} classNames="tr-message" key={message.key}><Message onSelect={onSelect} selected={selected} key={message.key} message={message} /></CSSTransition>
        ))}</TransitionGroup>
    );
};

interface IProps {
    onSend: (message: string) => void;
    onBack: any;
    conversation: IConversation;
    onUserDetail: (user: IUser) => void;
    onSelect: (id: string, selected: boolean) => void;
    selected: Map<string, boolean>;
}


export default ({ onSend, conversation, ...props }: IProps) => {
    if (!conversation.user) {
        return (
            <Welcome conversation={conversation} />
        )
    }
    return (
        <div className="chat">
            <MessageList
                onSelect={props.onSelect}
                selected={props.selected}
                conversation={conversation} messages={conversation.messages} />
            <div className="chat-footer"><Composer conversation={conversation} isTyping={conversation.isTyping} onSend={onSend} /></div>
        </div>
    )
};
