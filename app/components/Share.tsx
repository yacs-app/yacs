import React, { useMemo, useState } from "react";
import { connect } from "react-redux";
import type { AppState } from "../store";
import type { IConversation } from "../store/conversation/types";
import App from "./layouts/App";
import { getUserColor, toThumb } from "./name";
import {
    Badge, ListItem, ListItemAvatar, Avatar, List, ListItemText, Modal, Dialog, DialogTitle
} from "@material-ui/core";
import DownloadIcon from "@material-ui/icons/CloudDownload";
import Youtube from "./downloaders/Youtube";
import * as conversationAction from "../store/conversation/action";
import { RouteComponentProps } from "react-router-dom";

interface IConversationProps {
    conversation: IConversation;
    onSelect(): void;
}

function Conversation({ conversation, onSelect }: IConversationProps) {
    const user = conversation.isGroup
        ? { _id: conversation._id, name: conversation.name, avatar: undefined }
        : conversation.user || {
            _id: "0000",
            name: "Not Connected",
            isOnline: false
        };
    const color = getUserColor(user._id);

    const thumb = useMemo(() => toThumb(user), [user.name]);

    return (
        <ListItem button onClick={onSelect}>
            <ListItemAvatar>
                <Avatar src={user.avatar} style={{ backgroundColor: color }}>
                    {thumb}
                </Avatar>
            </ListItemAvatar>
            <ListItemText primary={user.name} />
        </ListItem>
    );
}

interface IProps extends RouteComponentProps {
    conversations: IConversation[];
}

const isYoutubeLink = (link: string) => /^https?:\/\/(youtu\.be|www\.youtube\.com)/.test(link);

function Share(props: IProps) {
    const query = (new URL(window.location as any)).searchParams;
    const text = query.get("text");

    const handleSelect = async (conversation: IConversation) => {
        if (text) {
            conversationAction.sendMessage(conversation, text);
        }
        props.history.replace(`/${conversation._id}`);
    };

    return (
        <App title="Share">
            <List style={{ flex: "1 1 auto", overflow: "auto" }}>
                {props.conversations.map((conversation) => (
                    <Conversation
                        onSelect={() => handleSelect(conversation)}
                        key={conversation._id}
                        conversation={conversation}
                    />
                ))}
            </List>
        </App>
    );
}

const mapState = ({ conversation }: AppState) => ({
    conversations: conversation.data
});

export default connect(mapState)(Share);
