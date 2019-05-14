import React from "react";
import Composer from "./Composer";
import "./chat.scss";
import Icon from "./Icon";
import Thumbnail from "./Thumbnail";

const fakeUser = {
    _id: "21332",
    name: "Adil"
};

const Header = () => (
    <div><Icon name="arrow-left" /> <Thumbnail user={fakeUser} /> Chat Header</div>
);

interface IMessage {
    text: string;
    isAuthor?: boolean;
}
const Message = ({text, isAuthor}: IMessage) => (
    <div className={`chat-message-item ${isAuthor ? "is-author" : ""}`}>
        <div className="chat-message-text">{text}</div>
    </div>
);

const MessageList = () => (
    <div className="chat-message-list">
        <Message text="Hi there?" />
        <Message text="Whats up" isAuthor />
    </div>
);

interface IProps {
    onSend: (message: string) => void;
}

export default ({onSend}: IProps) => (
    <div className="chat">
        <div className="chat-header"><Header /></div>
        <div className="chat-message"><MessageList /></div>
        <div className="chat-footer"><Composer onSend={onSend} /></div>
    </div>
)