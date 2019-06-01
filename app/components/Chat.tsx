import React from "react";
import Composer from "./Composer";
import "./chat.scss";
import Icon from "./Icon";
import Thumbnail from "./Thumbnail";
import { IMessage, IConversation } from "../store/conversation/types";
import { IUser } from "../store/user/types";
import timeFormat from "../lib/timeFormat";

interface IChatHeader {
    user ?: IUser;
    onBack: () => void;
    onUserDetail: (user: IUser) => void;
}
const Header = ({user, onBack, onUserDetail}: IChatHeader) => (
    <div>
        <a className="btn-back" href="#" onClick={onBack}><Icon name="arrow-left" /><Thumbnail user={user} /></a>
        <div>
            <a href="#" className="btn-user-detail" onClick={user ? onUserDetail.bind(null, user) : undefined}>{ user ? user.name : 'Waiting for join...' }</a>
            { user && <div>{ user.isOnline ? 'Online' : timeFormat(user.lastSeen) }</div> }
        </div>
    </div>
);

interface IMessageProps {
    message: IMessage;
}

const Message = ({message}: IMessageProps) => (
    <div className={`${message.type} chat-message-item ${message.isAuthor ? "is-author" : ""}`}>
        <div className="chat-message-text">{message.text}</div>
        <div><time>{timeFormat(message.createdAt)}</time></div>
    </div>
);

interface IMessageListProps {
    messages: IMessage[];
}

const MessageList = ({messages}: IMessageListProps) => (
    <div className="chat-message-list">
        {messages.map((message) => <Message key={message._id} message={message} /> )}
    </div>
);

interface IProps {
    onSend: (message: string) => void;
    onBack: any;
    conversation: IConversation;
    onUserDetail: (user: IUser) => void;
}

export default ({onSend, onBack, conversation, onUserDetail}: IProps) => (
    <div className="chat">
        <div className="chat-header"><Header user={conversation.user} onBack={onBack} onUserDetail={onUserDetail} /></div>
        <div className="chat-message"><MessageList messages={conversation.messages} /></div>
        <div className="chat-footer"><Composer isTyping={conversation.isTyping} onSend={onSend} /></div>
    </div>
);
