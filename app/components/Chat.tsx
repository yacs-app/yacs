import React from "react";
import Composer from "./Composer";
import "./chat.scss";
import { IConversation } from "../store/conversation/types";
import { IUser } from "../store/user/types";
import "./message-swipeable.scss";

import Loading from "./Loading";
import Welcome from "./chat/Welcome";
import Message from "./chat/Message";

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
    if (conversation.isFetching) {
        return (
            <Loading />
        )
    }
    return (
        <>
            <div className="chat chat-message">
                { conversation.messages.map((message) => <Message
                    key={message.key}
                    onSelect={props.onSelect}
                    selected={props.selected}
                    message={message}
                    />
                )}
            </div>
            <div style={{flex: 'none'}} className="chat-footer">
                <Composer conversation={conversation} isTyping={conversation.isTyping} onSend={onSend} />
            </div>
        </>
    )
};
