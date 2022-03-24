import React from "react";
import Composer from "./Composer";
import "./chat.scss";
import type { IConversation } from "../../conversation/types";
import Welcome from "./Welcome";
import Message from "./Message";
import CircularProgress from "@material-ui/core/CircularProgress";
import styled from "styled-components";
import "./message-swipeable.scss";
import { useSelector } from "../../store/hooks";

interface IProps {
    onSend: (message: string) => void;
    conversation: IConversation;
    onSelect: (id: string, selected: boolean) => void;
    selected: Set<string>;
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

export default function Chat({ onSend, conversation, ...props }: IProps) {
    const messages = useSelector(
        (state) => state.message[conversation._id] || [],
        (a, b) => {
            return a === b;
        }
    );
    return (
        <>
            <div onScroll={props.onScroll} className="chat chat-messages">
                {messages.map((message) => (
                    <Message key={message.key} onSelect={props.onSelect} selected={props.selected} message={message} />
                ))}
                {!conversation.isGroup && !conversation.user && <Welcome conversation={conversation} />}
                {props.isPaging && (
                    <LoadingNext>
                        <CircularProgress size={16} thickness={5} />
                    </LoadingNext>
                )}
            </div>
            <div style={{ flex: "none" }} className="chat-footer">
                <Composer conversation={conversation} onSend={onSend} />
            </div>
        </>
    );
}
