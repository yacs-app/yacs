import React from "react";
import Composer from "./Composer";
import "./chat.scss";
import Icon from "./Icon";
import Thumbnail from "./Thumbnail";
import { IMessage } from "../store/conversation/types";

const fakeUser = {
    _id: "21332",
    name: "Adil"
};

const Header = ({onBack}: any) => (
    <div><a onClick={onBack}><Icon name="arrow-left" /></a><Thumbnail user={fakeUser} /> Chat Header</div>
);

interface IMessageProps {
    message: IMessage;
}
const Message = ({message}: IMessageProps) => (
    <div className={`chat-message-item ${message.isAuthor ? "is-author" : ""}`}>
        <div className="chat-message-text">{message.text}</div>
    </div>
);

interface IMessageListProps {
    messages: IMessage[];
}

const MessageList = ({messages}: IMessageListProps) => (
    <div className="chat-message-list">
        {messages.map((message) => <Message key={message._id} message={message}  /> )}
    </div>
);

interface IProps {
    onSend: (message: string) => void;
    onBack: any;
    messages: IMessage[];
}

export default ({onSend, onBack, messages}: IProps) => (
    <div className="chat">
        <div className="chat-header"><Header onBack={onBack} /></div>
        <div className="chat-message"><MessageList messages={messages} /></div>
        <div className="chat-footer"><Composer onSend={onSend} /></div>
    </div>
);
