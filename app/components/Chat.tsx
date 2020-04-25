import React from "react";
import Composer from "./Composer";
import "./chat.scss";
import { IMessage, IConversation } from "../store/conversation/types";
import { IUser } from "../store/user/types";
import "./message-swipeable.scss";

import Loading from "./Loading";
import Welcome from "./chat/Welcome";
import Message from "./chat/Message";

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
        <div className="chat">
            {messages.map((message) => (
                <Message key={message.key} onSelect={onSelect} selected={selected} message={message} />
            ))}
        </div>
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
        <>
            <MessageList
                onSelect={props.onSelect}
                selected={props.selected}
                conversation={conversation} messages={conversation.messages} />
            <div style={{flex: 'none'}} className="chat-footer"><Composer conversation={conversation} isTyping={conversation.isTyping} onSend={onSend} /></div>
        </>
    )
};
