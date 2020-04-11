import React from "react";
import Composer from "./Composer";
import "./chat.scss";
// import Icon from "./Icon";
// import Thumbnail from "./Thumbnail";
import { IMessage, IConversation } from "../store/conversation/types";
import { IUser } from "../store/user/types";
import Time from "../libs/Time";


interface IMessageProps {
    message: IMessage;
}

const Message = ({message}: IMessageProps) => (
    <div className={`${message.type} chat-message-item ${message.isAuthor ? "is-author" : ""}`}>
        <div className="chat-message-text">{message.text}</div>
        <div><time>{<Time value={message.createdAt} />}</time></div>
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

export default ({onSend, conversation}: IProps) => (
    <div className="chat">
        <div className="chat-message"><MessageList messages={conversation.messages} /></div>
        <div className="chat-footer"><Composer isTyping={conversation.isTyping} onSend={onSend} /></div>
    </div>
);
