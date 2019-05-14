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

const Message = () => (
    <div className="chat-message">hello message</div>
)

export default () => (
    <div className="chat">
        <div className="chat-header"><Header /></div>
        <div className="chat-message"><Message /></div>
        <div className="chat-footer"><Composer /></div>
    </div>
)