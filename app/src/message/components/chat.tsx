import React from "react";
import { Composer } from "./composer";
import type { IConversation } from "../../conversation/types";
import { Welcome } from "./welcome";
import { Message } from "./message";
import { useDispatch, useSelector } from "../../store/hooks";
import { InfiniteLoader, Wait, IconButton, ButtonBase, Time } from "@yacs/ui";
import { useLoadingBar } from "react-top-loading-bar";

import { useEffect } from "react";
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
import { fetchNextMessages, sendMessage, updateSeen } from "../message-service";
import { useOnMessage, useScrollToBottom } from "../message-hooks";
import * as call from "../../call/call-service";
import { flex } from "src/styles/css";
import { messageActions } from "../redux/message-slice";
import { conversationActions } from "src/conversation/redux/conversation-slice";
import { fetchConversationThunk } from "src/conversation/redux/thunk";
import { removeMessages } from "../redux/message-thunk";
import { Global } from "@emotion/react";
import { swipeable } from "./message-swipeable.style";
import { chatFooter, chatMessages } from "./chat.style";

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

  const handleCopySelected = React.useCallback(() => {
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
  }, [selected, conversation?.messages, onClearSelection]);

  const handleDetail = React.useCallback(() => {
    navigate(`/${conversation?._id}/details`);
  }, [navigate, conversation?._id]);

  const handleDeleteSelected = React.useCallback(async () => {
    confirm("Only your messages will be deleted, sure to continue?", async () => {
      await dispatch(removeMessages({ conversationId: conversation._id, id: selected }));
      onClearSelection();
    });
  }, [confirm, dispatch, conversation._id, selected, onClearSelection]);

  const handleCall = React.useCallback(() => {
    call.make(conversation?._id!);
  }, [conversation?._id]);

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

interface IProps {
  conversation: IConversation;
  onSelect: (id: string, selected: boolean) => void;
  selected: Set<string>;
}

export function Chat({ conversation, ...props }: IProps) {
  const dispatch = useDispatch();
  const loader = useLoadingBar();
  const messages = useSelector(
    (state) => state.message[conversation._id] || [],
    (a, b) => {
      return a === b;
    },
  );
  const [ref, scroll] = useScrollToBottom();

  async function handleNext() {
    loader.start();
    const nextMessages = await fetchNextMessages(conversation, messages);
    dispatch(messageActions.append({ conversationId: conversation._id, messages: nextMessages }));
    loader.complete();
  }

  function setActiveConversation() {
    dispatch(conversationActions.set({ active: conversation._id }));
    dispatch(notificationAction.clearByRef(conversation._id));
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
    updateSeen(conversation);
    return () => {
      dispatch(conversationActions.set({ active: undefined }));
    };
  }, [conversation._id]);

  return (
    <>
      <Global styles={swipeable} />
      <InfiniteLoader ref={ref} threshold={30} onNext={handleNext} css={[flex.flex(1), chatMessages]} className="chat">
        {messages.map((message) => (
          <Message key={message.key} onSelect={props.onSelect} selected={props.selected} message={message} />
        ))}
        {!conversation.isGroup && !conversation.user && <Welcome conversation={conversation} />}
      </InfiniteLoader>
      <div style={{ flex: "none" }} css={chatFooter}>
        <Composer conversation={conversation} onSend={handleSend} />
      </div>
    </>
  );
}
