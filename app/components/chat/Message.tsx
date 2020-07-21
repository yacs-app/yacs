/* eslint-disable default-case */
import React, { useMemo } from "react";
import ReplyIcon from "@material-ui/icons/Reply";
import Box from "@material-ui/core/Box";
import classnames from "classnames";
import { useDispatch } from "react-redux";
import { SwipeableListItem } from "@sandstreamdev/react-swipeable-list";
import { IMessage, MessageStatus } from "../../store/conversation/types";
import * as conversationAction from "../../store/conversation/action";
import styled from "styled-components";
import Time from "../../libs/Time";
import { focusInput } from "../Composer";
import LongPress from "react-long";
import { useHistory } from "react-router-dom";
import ShareFile from "./ShareFile";
import Wait from "../Wait";
import Tooltip from "@material-ui/core/Tooltip";
import ErrorIcon from "@material-ui/icons/ErrorOutline";
import { useHint } from "./hint";
import Linkify from "react-linkify";
import type { IUser } from "../../store/user/types";
import ButtonBase from "@material-ui/core/ButtonBase";
import { getUserColor } from "../name";
import CallHistory from "./CallHistory";

interface IMessageOptionProps {
    message: IMessage;
    onEdit(message: IMessage): void;
    onDelete(message: IMessage): void;
    onReply(message: IMessage): void;
}

const MessageFooter = styled.div`
    font-size: 0.8em;
    color: rgba(0, 0, 0, 0.5);
    font-weight: bold;
    margin-top: 2px;
`;

const ParentMessage = styled.div`
    padding: 10px;
    border-radius: 5px;
    border-left: 2px solid teal;
    background: #2b151512;
    margin-bottom: 10px;
`;
function AlertError({ children }: { children: any }) {
    const message = useMemo(() => {
        if (typeof children === "string") {
            return children;
        }
        if (children instanceof Error) {
            return children.message;
        }
        return <pre>{JSON.stringify(children, null, 2)}</pre>;
    }, [children]);

    return (
        <span style={{ color: "#f44336" }}>
            <ErrorIcon
                style={{
                    fontSize: "0.8rem",
                    display: "inline-block",
                    verticalAlign: "middle",
                }}
            />
            &nbsp;
            <span>{message}</span>
        </span>
    );
}
export const renderMessageStatus = (message: IMessage) => {
    if (message.error) {
        return <AlertError>{message.error}</AlertError>;
    }

    if (message.type === "call") {
        return null;
    }

    if (message.status === MessageStatus.COMPLETED) {
        return message.isAuthor ? "file sent" : "downloaded";
    }

    if (message.status === MessageStatus.ACCEPTED) {
        return "accepted";
    }
    if (message.status === MessageStatus.CANCELLED) {
        return "cancelled";
    }
    if (!message.isAuthor) {
        return null;
    }
    if (message.type === "file") {
        switch (message.status) {
        case MessageStatus.SENDING:
            return "requesting...";
        case MessageStatus.SENT:
            return "request sent";
        case MessageStatus.DELIVERED:
            return "request delivered";
        case MessageStatus.SEEN:
            return "not accepted yet.";
        }
    }

    switch (message.status) {
    case MessageStatus.SENDING:
        return <Wait>sending</Wait>;
    case MessageStatus.SENT:
        return "sent";
    case MessageStatus.DELIVERED:
        return "delivered";
    case MessageStatus.SEEN:
        return "seen";
    }
};

const handleFocusMessage = (id?: string) => {
    const el = document.getElementById(id!);
    if (!el) {
        return;
    }
    el.scrollIntoView({
        behavior: "smooth",
    });
    el.classList.add("highlight");
    setTimeout(() => {
        el.classList.remove("highlight");
    }, 1000);
};

const MessageContent = ({ message }: { message: IMessage }) => {
    const history = useHistory();
    const handleOpen = () => {
        if (message.status === MessageStatus.SENDING) {
            return;
        }
        history.push(
            `/${message.conversationId}/photos/${message._id}?path=${message.file}`
        );
    };
    if (message.type === "image") {
        return (
            <div>
                <img style={{ maxWidth: "100%" }} onClick={handleOpen} src={message.thumb} />
            </div>
        );
    }

    if (message.type === "call") {
        return <CallHistory message={message} />;
    }
    return <Linkify>{message.text}</Linkify>;
};

interface IMessageUserProps {
    user: IUser;
}

function MessageUser(props: IMessageUserProps) {
    const user = props.user;
    const color = useMemo(() => getUserColor(user._id), []);
    return (
        <div style={{ color }}>
            <ButtonBase
                style={{
                    padding: 3,
                    marginLeft: -3,
                    marginRight: -3,
                    borderRadius: 3,
                }}
            >
                {props.user.name}
            </ButtonBase>
        </div>
    );
}

const useSelectable = (message: IMessage) => useMemo(() => {
    if (message.type === "info") {
        return false;
    }
    if (message.status === MessageStatus.SENDING) {
        return false;
    }
    if (
        (message.type === "file"
                && message.status === MessageStatus.ACCEPTED)
            || message.status === MessageStatus.PROGRESS
    ) {
        return false;
    }
    return true;
}, [message.status]);

interface IMessageProps {
    message: IMessage;
    selected: Map<string, boolean>;
    onSelect: (id: string, is: boolean) => void;
}

const Message = ({ message, selected, onSelect }: IMessageProps) => {
    const dispatch = useDispatch();
    const hasSelection = Boolean(selected.size);
    const isSelected = message._id && selected.has(message._id);
    const label = useMemo(() => renderMessageStatus(message), [
        message.label,
        message.status,
        message.error,
    ]);
    const isSelectable = useSelectable(message);
    const hint = useHint(message);
    const handleReply = () => {
        dispatch(conversationAction.addReply(message));
        hint?.close();
        focusInput();
    };

    const className = classnames(message.type || "text", "chat-message-item", {
        "is-author": message.isAuthor,
        selected: isSelected,
    });

    const handleSelect = (e: any) => {
        if (!isSelectable) {
            return;
        }
        onSelect(message._id!, !isSelected);
        hint?.close();
    };

    return (
        <SwipeableListItem
            blockSwipe={!isSelectable}
            threshold={0.1}
            scrollStartThreshold={100}
            swipeRight={{
                content: (
                    <div>
                        Reply
                        {' '}
                        <ReplyIcon />
                    </div>
                ),
                action: handleReply,
            }}
        >
            <LongPress
                onPress={hasSelection ? handleSelect : undefined}
                onLongPress={handleSelect}
            >
                <div
                    style={{ userSelect: "none" }}
                    id={message._id ?? message.key}
                    onDoubleClick={handleSelect}
                    className={className}
                >
                    <Tooltip
                        arrow
                        title={hint.title}
                        open={hint.open}
                        placement={hint.placement as any}
                    >
                        <Box className="chat-message-text">
                            {message.user && (
                                <MessageUser user={message.user} />
                            )}
                            {message.parent && (
                                <ParentMessage
                                    onClick={() => handleFocusMessage(message.parent?._id)}
                                >
                                    {message.parent.text}
                                </ParentMessage>
                            )}
                            {message.type === "file" ? (
                                <ShareFile message={message} />
                            ) : (
                                <MessageContent message={message} />
                            )}
                        </Box>
                    </Tooltip>
                    <MessageFooter>
                        <Time value={message.createdAt} />
                        {label && (
                            <span>
                                {' '}
                                {label}
                            </span>
                        )}
                        {message.label && <div>{message.label}</div>}
                    </MessageFooter>
                </div>
            </LongPress>
        </SwipeableListItem>
    );
};

// export default Message;
export default React.memo(Message);
