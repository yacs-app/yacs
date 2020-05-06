import React, { useState, useMemo } from "react";
import ReplyIcon from "@material-ui/icons/Reply";
import Box from "@material-ui/core/Box";
import classnames from "classnames";
import { useDispatch } from "react-redux";
import { SwipeableListItem } from "@sandstreamdev/react-swipeable-list";
import { IMessage, MessageStatus } from "../../store/conversation/types";
import * as conversationAction from "../../store/conversation/action";
import IconClose from "@material-ui/icons/Close";
import styled from "styled-components";
import Time from "../../libs/Time";
import { IconButton } from "@material-ui/core";
import { focusInput } from "../Composer";
import LongPress from "react-long";
import { useHistory } from "react-router-dom";
import ShareFile from "./ShareFile";
import Wait from "../Wait";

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
    margin-top: 2px;
`;

const ParentMessage = styled.div`
    padding: 10px;
    border-radius: 5px;
    border-left: 2px solid teal;
    background: #2b151512;
    margin-bottom: 10px;
`;

export const renderMessageStatus = (message: IMessage) => {
    if (message.type === "file") {
        switch(message.status) {
            case MessageStatus.SENDING:
                return "requesting..."
            case MessageStatus.SENT:
                return "request sent";
            case MessageStatus.DELIVERED:
                return "request delivered";
            case MessageStatus.SEEN:
                return "request seen";
            case MessageStatus.ACCEPTED:
                return "downloading";
        }
    }
    switch(message.status) {
        case MessageStatus.SENDING:
            return <Wait>sending</Wait>;
        case MessageStatus.SENT:
            return "sent";
        case MessageStatus.DELIVERED:
            return "delivered";
        case MessageStatus.SEEN:
            return "seen";
    }
}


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
    const history = useHistory();
    const handleOpen = () => {
        if (message.status === MessageStatus.SENDING) {
            return;
        }
        history.push(`/${message.conversationId}/photos?path=${message.file}`)
    }
    if (message.type === "image") {
        return (
            <div>
                <img style={{maxWidth: "100%"}} onClick={handleOpen} src={message.thumb} />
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
    onSelect: (id: string, is: boolean) => void;
}

let hasTouch = false;
try {
    document.createEvent("TouchEvent");
    hasTouch = true;
} catch(err) {

}


const Message = ({message, selected, onSelect}: IMessageProps) => {
    const dispatch = useDispatch();
    const hasSelection = Boolean(selected.size);
    const isSelected = message._id && selected.has(message._id);
    const label = useMemo(() => renderMessageStatus(message), [message.status]);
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
            <LongPress
                onPress={hasSelection ? handleSelect : undefined}
                onLongPress={handleSelect}>
            <div
                style={{userSelect: "none"}}
                id={message._id}
                onDoubleClick={handleSelect}
                className={className}>
                <Box boxShadow={1} className="chat-message-text">
                    {message.parent && <ParentMessage onClick={() => handleFocusMessage(message.parent?._id)}>{message.parent.text}</ParentMessage>}
                    { message.type === "file" ? <ShareFile message={message} /> : <MessageContent message={message} /> }
                </Box>
                <MessageFooter>
                    <Time value={message.createdAt} />
                    { message.isAuthor && label && <span>{" "}{label}</span> }
                </MessageFooter>
            </div>
            </LongPress>
        </SwipeableListItem>
    );
}

export default React.memo(Message);
