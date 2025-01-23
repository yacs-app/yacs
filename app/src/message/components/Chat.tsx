import Composer from "./Composer";
import "./chat.scss";
import type { IConversation } from "../../conversation/types";
import Welcome from "./Welcome";
import Message from "./Message";
import styled from "@emotion/styled";
import "./message-swipeable.scss";
import { useDispatch, useSelector } from "../../store/hooks";
import { CircularProgress, InfiniteLoader, Wait, IconButton, ButtonBase, Time } from "@yacs/ui";
import { useEffect, useState } from "react";
import * as conversationAction from "../../conversation/conversation.action";
import * as messageAction from "../message.action";
import * as notificationAction from "../../notification/notification.action";
import {
  Close as CloseIcon,
  Delete as DeleteIcon,
  FileCopy as CopyIcon,
  SelectAll as SelectAllIcon,
  Call as CallIcon,
} from "@yacs/ui/icons";

import { useConfirm } from "src/components/dialog";
import { useNavigate } from "react-router";
import { fetchNextMessages, sendMessage } from "../message.service";
import { useOnMessage, useScrollToBottom } from "../message.hooks";
import * as call from "../../call/call.action";
import { flex } from "src/styles/css";
import { messageActions } from "../redux/slice";
import { conversationActions } from "src/conversation/redux/slice";
import { fetchConversationThunk } from "src/conversation/redux/thunk";

interface HeadingProps {
  selected: Set<string>;
  onClearSelection: () => void;
  conversation: IConversation;
  onSelectAll(): void;
}

export function Heading({ selected, onClearSelection, onSelectAll, conversation }: HeadingProps) {
  const confirm = useConfirm();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  function handleCopySelected() {
    let txt: string = "";
    for (const id of selected.keys()) {
      const message = conversation?.messages.find((m) => m._id === id);
      if (!message) {
        continue;
      }
      if (txt) {
        txt += "\n";
      }
      txt += message.text;
    }
    navigator.clipboard.writeText(txt).then(() => {
      onClearSelection();
    });
  }

  const handleDetail = () => {
    navigate(`/${conversation?._id}/details`);
  };

  const handleDeleteSelected = async () => {
    confirm("Only your messages will be deleted, sure to continue?", async () => {
      await dispatch(messageAction.removeMessages(conversation._id, selected) as any);
      onClearSelection();
    });
  };

  function handleCall() {
    call.make(conversation?._id!);
  }

  if (selected.size) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <IconButton style={{ color: "#fff" }} onClick={onClearSelection}>
          <CloseIcon />
        </IconButton>
        <span>{selected.size} Items</span>
        <div>
          <IconButton style={{ color: "#fff" }} onClick={handleDeleteSelected} title="Delete">
            <DeleteIcon />
          </IconButton>
          <IconButton style={{ color: "#fff" }} onClick={handleCopySelected} title="Copy">
            <CopyIcon />
          </IconButton>
          <IconButton style={{ color: "#fff" }} onClick={onSelectAll} title="Select All">
            <SelectAllIcon />
          </IconButton>
        </div>
      </div>
    );
  }
  if (conversation.isGroup) {
    return (
      <ButtonBase style={{ display: "block", padding: 8, borderRadius: 3 }} component="div" onClick={handleDetail}>
        <div>
          <strong>{conversation.name || "No name"}</strong>
        </div>
        <div style={{ fontSize: "0.9em" }}>{conversation.typing && <Wait>{conversation.typing}</Wait>}</div>
      </ButtonBase>
    );
  }
  const user = conversation.user;
  if (!user) {
    return null;
  }
  return (
    <div css={[flex()]}>
      <ButtonBase style={{ display: "block", padding: 8, borderRadius: 3, flex: 1 }} component="div" onClick={handleDetail}>
        <div>
          <strong>{user.name}</strong>
        </div>
        <div style={{ fontSize: "0.9em" }}>
          {conversation.typing ? (
            <Wait>{conversation.typing}</Wait>
          ) : user.isOnline ? (
            "online"
          ) : (
            <span>
              Last seen&nbsp;
              <Time value={user.lastSeen} />
            </span>
          )}
        </div>
      </ButtonBase>
      {!conversation.isGroup && (
        <IconButton onClick={handleCall} color="inherit">
          <CallIcon />
        </IconButton>
      )}
    </div>
  );
}

const LoadingNext = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 48px;
  display: flex;
  overflow: hidden;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
`;

interface IProps {
  conversation: IConversation;
  onSelect: (id: string, selected: boolean) => void;
  selected: Set<string>;
}
export default function Chat({ conversation, ...props }: IProps) {
  const dispatch = useDispatch();
  const [isPaging, setPaging] = useState(false);
  const messages = useSelector(
    (state) => state.message[conversation._id] || [],
    (a, b) => {
      return a === b;
    },
  );
  const [ref, scroll] = useScrollToBottom();

  async function handleNext() {
    setPaging(true);
    const nextMessages = await fetchNextMessages(conversation, messages);
    dispatch(messageActions.append({ conversationId: conversation._id, messages: nextMessages }));
    setPaging(false);
  }

  function setActiveConversation() {
    dispatch(conversationActions.set({ active: conversation._id }));
    dispatch(notificationAction.clearByRef(conversation._id));
  }
  function updateSeen() {
    dispatch(messageAction.updateSeen(conversation));
  }

  function handleSend(message: string) {
    sendMessage(conversation, { text: message });
    scroll();
  }

  useOnMessage((message) => {
    if (message.conversationId === conversation._id) {
      scroll();
    }
  });

  useEffect(() => {
    dispatch(fetchConversationThunk(conversation._id));
    setActiveConversation();
    updateSeen();
    return () => {
      dispatch(conversationAction.setActive(undefined as any));
    };
  }, [conversation._id]);

  return (
    <>
      <InfiniteLoader ref={ref} threshold={30} onNext={handleNext} className="chat chat-messages">
        {isPaging && (
          <LoadingNext>
            <CircularProgress size={16} thickness={5} />
          </LoadingNext>
        )}
        {messages.map((message) => (
          <Message key={message.key} onSelect={props.onSelect} selected={props.selected} message={message} />
        ))}
        {!conversation.isGroup && !conversation.user && <Welcome conversation={conversation} />}
      </InfiniteLoader>

      <div style={{ flex: "none" }} className="chat-footer">
        <Composer conversation={conversation} onSend={handleSend} />
      </div>
    </>
  );
}
