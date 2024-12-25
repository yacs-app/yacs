import { useMemo } from "react";
import { connect } from "react-redux";
import type { AppState } from "../../store";
import type { IConversation } from "../types";
import App from "../../layouts/App";
import { getUserColor, toThumb } from "../../../libs/name";
import { ListItemAvatar, Avatar, List, ListItemText, ListItemButton } from "ui";
import { sendMessage } from "../../message/message.service";
import { useNavigate } from "react-router";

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
              isOnline: false,
          };
    const color = getUserColor(user._id);

    const thumb = useMemo(() => toThumb(user), [user.name]);

    return (
        <ListItemButton onClick={onSelect}>
            <ListItemAvatar>
                <Avatar src={user.avatar} style={{ backgroundColor: color }}>
                    {thumb}
                </Avatar>
            </ListItemAvatar>
            <ListItemText primary={user.name} />
        </ListItemButton>
    );
}

interface IProps {
    conversations: IConversation[];
}

function Share(props: IProps) {
    const query = new URL(window.location as any).searchParams;
    const text = query.get("text");

    const navigate = useNavigate();
    const handleSelect = async (conversation: IConversation) => {
        if (text) {
            sendMessage(conversation, { text });
        }
        navigate(`/${conversation._id}`, { replace: true });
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
    conversations: conversation.data,
});

export default connect(mapState)(Share);
