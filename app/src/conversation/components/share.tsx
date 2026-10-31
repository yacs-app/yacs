import { useMemo } from "react";
import { useSelector } from "src/store/hooks";
import type { IConversation } from "../types";
import { App } from "../../layouts/app";
import { getUserColor, toThumb } from "../../helpers/name";
import { ListItemAvatar, Avatar, List, ListItemText, ListItemButton } from "src/components/ui";
import { sendMessage } from "../../message/message-service";
import { useNavigate, useSearchParams } from "react-router";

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

export function Share() {
  const conversations = useSelector((state) => state.conversation.data);
  const [searchParams] = useSearchParams();
  const text = searchParams.get("text");

  const navigate = useNavigate();
  async function handleSelect(conversation: IConversation) {
    if (text) {
      sendMessage(conversation, { text });
    }
    navigate(`/${conversation._id}`, { replace: true });
  }

  return (
    <App title="Share">
      <List style={{ flex: "1 1 auto", overflow: "auto" }}>
        {conversations.map((conversation) => (
          <Conversation onSelect={() => handleSelect(conversation)} key={conversation._id} conversation={conversation} />
        ))}
      </List>
    </App>
  );
}
