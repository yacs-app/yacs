import React from "react";
import Composer from "./Composer";
import "./chat.scss";
import type { IConversation } from "../../conversation/types";
import Welcome from "./Welcome";
import Message from "./Message";
import styled from "styled-components";
import "./message-swipeable.scss";
import { useSelector } from "../../store/hooks";
import { CircularProgress, InfiniteLoader } from "ui";

interface IProps {
    onSend: (message: string) => void;
    conversation: IConversation;
    onSelect: (id: string, selected: boolean) => void;
    selected: Set<string>;
    onNext: () => any;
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

export default function Chat({ onSend, conversation, ...props }: IProps) {
    const messages = useSelector(
        (state) => state.message[conversation._id] || [],
        (a, b) => {
            return a === b;
        }
    );
    return (
        <>
            <InfiniteLoader threshold={30} onNext={props.onNext} className="chat chat-messages">
                {messages.map((message) => (
                    <Message key={message.key} onSelect={props.onSelect} selected={props.selected} message={message} />
                ))}
                {!conversation.isGroup && !conversation.user && <Welcome conversation={conversation} />}
                {props.isPaging && (
                    <LoadingNext>
                        <CircularProgress size={16} thickness={5} />
                    </LoadingNext>
                )}
            </InfiniteLoader>
            <div style={{ flex: "none" }} className="chat-footer">
                <Composer conversation={conversation} onSend={onSend} />
            </div>
        </>
    );
}
