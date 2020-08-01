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

interface IConversationProps {
    conversation: IConversation;
}

function Conversation({ conversation }: IConversationProps) {
    const user = conversation.isGroup
        ? { _id: conversation._id, name: conversation.name, avatar: undefined }
        : conversation.user || {
            _id: "0000",
            name: "Not Connected",
            isOnline: false
        };
    const handleSelect = () => {
        // Do send here
    };

    const color = getUserColor(user._id);

    const thumb = useMemo(() => toThumb(user), [user.name]);

    return (
        <ListItem button onClick={handleSelect}>
            <ListItemAvatar>
                <Avatar src={user.avatar} style={{ backgroundColor: color }}>
                    {thumb}
                </Avatar>
            </ListItemAvatar>
            <ListItemText primary={user.name} />
        </ListItem>
    );
}

interface IProps {
    conversations: IConversation[];
}

const isYoutubeLink = (link: string) => /^https?:\/\/(youtu\.be|www\.youtube\.com)/.test(link);

function Share(props: IProps) {
    const [isDownloading, setDownloading] = useState(false);
    const query = new URL(window.location as any).searchParams;
    const url = query.get("text");
    const isDownloadable = url && isYoutubeLink(url);

    return (
        <App title="Share">
            <List style={{ flex: "1 1 auto", overflow: "auto" }}>
                {isDownloadable && (
                    <ListItem button onClick={() => setDownloading(true)}>
                        <ListItemAvatar>
                            <Avatar>
                                <DownloadIcon />
                            </Avatar>
                        </ListItemAvatar>
                        <ListItemText primary="Download" />
                    </ListItem>
                )}
                {props.conversations.map((conversation) => (
                    <Conversation key={conversation._id} conversation={conversation} />
                ))}
            </List>
            <Dialog open={isDownloading} onClose={() => setDownloading(false)}>
                <DialogTitle id="simple-dialog-title">Select media quality</DialogTitle>
                <Youtube link={url!} />
            </Dialog>
        </App>
    );
}

const mapState = ({ conversation }: AppState) => ({
    conversations: conversation.data
});

export default connect(mapState)(Share);
