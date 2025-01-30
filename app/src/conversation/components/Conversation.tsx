import React, { useState, useMemo } from "react";
import { type IConversation } from "../types";
import { toThumb, getUserColor } from "../../helpers/name";
import { useDispatch } from "src/store/hooks";
import { useScreen } from "@yacs/hooks";
import componentLoader from "../../components/component-loader";
import {
  Wait,
  Badge,
  Menu,
  MenuItem,
  IconButton,
  Avatar,
  ListItemAvatar,
  List,
  ListItemText,
  Time,
  ListItemButton,
} from "@yacs/ui";
import { MoreVert as MoreVertIcon } from "@yacs/ui/icons";
import Launcher from "./Launcher";
import { FixedSizeList } from "react-window";
import AutoSizer from "react-virtualized-auto-sizer";
import "../styles/conversation.scss";
import type { IMessage } from "../../message/message.interface";
import { useConfirm } from "../../components/dialog";
import { css } from "@emotion/react";
import { conversationsClass } from "../styles/conversation.style";
import { useActiveConversationId } from "../conversation-hooks";
import { background } from "src/styles/css";
import { useNavigate } from "react-router";
import { conversationActions } from "../redux/conversation-slice";

const HomePage = componentLoader(() => import("./Home"));

const styles: Record<string, React.CSSProperties> = {
  message: {
    display: "block",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    overflow: "hidden",
  },
};

const renderMessage = (messages: IMessage[], typing: false | string) => {
  if (!messages.length) {
    return "No messages";
  }
  const message = messages[0];
  return (
    <>
      <span style={styles.message}>{message.text}</span>
      <span
        className="row space-between"
        style={{
          textAlign: "right",
          flexDirection: "row-reverse",
          fontSize: "0.85em",
          paddingRight: 10,
        }}
      >
        <Time style={{ fontWeight: "bold" }} value={message.createdAt} />
        {typing && <Wait style={{ color: "green" }}>{typing}</Wait>}
      </span>
    </>
  );
};

const ConversationAction = ({ conversation }: { conversation: IConversation }) => {
  const [el, setEl] = useState<any>(null);
  const dispatch = useDispatch();
  const confirm = useConfirm();
  const handleDelete = async () => {
    const message = conversation.isGroup
      ? "Are you sure to leave the conversation?"
      : "Conversation will be deleted along with messages from both ends, are you sure ?";
    confirm(message, async () => {
      await dispatch(conversationActions.remove(conversation));
    });
  };

  return (
    <div style={{ position: "absolute", right: "1rem", zIndex: 100, top: "0.5rem" }}>
      <Menu open={Boolean(el)} anchorEl={el} onClose={() => setEl(null)}>
        <MenuItem onClick={handleDelete}>{conversation.isGroup ? "Leave" : "Delete"}</MenuItem>
      </Menu>
      <IconButton onClick={(e) => setEl(e.target)}>
        <MoreVertIcon />
      </IconButton>
    </div>
  );
};

interface IConversationProps {
  style?: React.CSSProperties;
  index: number;
  conversation: IConversation;
}
function getUser(conversation: IConversation) {
  if (conversation.isGroup) {
    return { _id: conversation._id, name: conversation.name, avatar: undefined };
  }
  if (conversation.user) {
    return conversation.user;
  }
  return {
    _id: "0000",
    name: "Not Connected",
    isOnline: false,
  };
}

const Conversation = ({ conversation, style }: IConversationProps) => {
  const user = getUser(conversation);
  const color = getUserColor(user._id);
  const activeId = useActiveConversationId();
  const navigate = useNavigate();
  const message = useMemo(() => renderMessage(conversation.messages, conversation.typing), [conversation]);
  const thumb = useMemo(() => toThumb(user), [user.name]);
  const primary = (
    <span
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        paddingRight: 25,
      }}
    >
      {user.name}
      <Badge badgeContent={conversation.unreads?.length} color="error" anchorOrigin={{ horizontal: "left", vertical: "top" }} />
    </span>
  );

  const handleSelect = () => {
    navigate(`/${conversation._id}`);
  };

  return (
    <div style={style}>
      <ListItemButton css={[activeId === conversation._id && background("gray", "50%")]} onClick={handleSelect}>
        <ListItemAvatar>
          {user.isOnline ? (
            <Badge
              overlap="circular"
              anchorOrigin={{
                vertical: "bottom",
                horizontal: "right",
              }}
              variant="dot"
              color="success"
            >
              <Avatar src={user.avatar} style={{ backgroundColor: color }}>
                {thumb}
              </Avatar>
            </Badge>
          ) : (
            <Avatar src={user.avatar} style={{ backgroundColor: color }}>
              {thumb}
            </Avatar>
          )}
        </ListItemAvatar>
        <ListItemText primary={primary} secondary={message} />
      </ListItemButton>
      <ConversationAction conversation={conversation} />
    </div>
  );
};

interface IProps {
  conversations: IConversation[];
  onAdd: () => any;
  length: number;
}

export function ConversationList({ conversations, length, onAdd }: IProps) {
  const isPhone = useScreen("mobile");
  if (length === 0) {
    return (
      <>
        {isPhone && <HomePage />}
        <Launcher onNewChat={onAdd} />
      </>
    );
  }

  return (
    <div
      className="conversations"
      css={[
        conversationsClass,
        css`
          padding-top: 8px;
          height: 100%;
        `,
      ]}
    >
      <AutoSizer>
        {({ width, height }) => (
          <List disablePadding>
            <FixedSizeList height={height! - 84} width={width!} itemCount={conversations.length} itemSize={84}>
              {({ index, style }) => {
                const c = conversations[index];
                return <Conversation index={index} conversation={c} key={c._id} style={style} />;
              }}
            </FixedSizeList>
          </List>
        )}
      </AutoSizer>
      <Launcher onNewChat={onAdd} />
    </div>
  );
}
