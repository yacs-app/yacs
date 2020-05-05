import React, { useState } from "react";
import Composer from "./Composer";
import "./chat.scss";
import { IConversation } from "../store/conversation/types";
import { IUser } from "../store/user/types";
import "./message-swipeable.scss";

import Loading from "./Loading";
import Welcome from "./chat/Welcome";
import Message from "./chat/Message";
import { CircularProgress } from "@material-ui/core";
import styled from "styled-components";
import textureImage from "../assets/chat-bg.jpeg";

interface IProps {
    onSend: (message: string) => void;
    onBack: any;
    conversation: IConversation;
    onUserDetail: (user: IUser) => void;
    onSelect: (id: string, selected: boolean) => void;
    selected: Map<string, boolean>;
    onScroll: (e: any) => void;
    isPaging: boolean;
}

const LoadingNext = styled.div`
    height: 48px;
    display: flex;
    overflow: hidden;
    justify-content: center;
    align-items: center;
    flex-shrink: 0;
`;

const Texture = styled.div`
    position: absolute;
    background-image: url(${textureImage});
    background-repeat: repeat;
    top: 0; left: 0; right: 0; bottom: 0;
    z-index: -1;
`;

export default function Chat ({ onSend, conversation, ...props }: IProps) {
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
            <Texture />
            <div onScroll={props.onScroll} className="chat chat-message">
                { conversation.messages.map((message) => <Message
                    key={message.key}
                    onSelect={props.onSelect}
                    selected={props.selected}
                    message={message}
                    />
                )}
                { props.isPaging && <LoadingNext><CircularProgress size={16} thickness={5} /></LoadingNext> }
            </div>
            <div style={{flex: 'none'}} className="chat-footer">
                <Composer conversation={conversation} isTyping={conversation.isTyping} onSend={onSend} />
            </div>
        </>
    )
};
