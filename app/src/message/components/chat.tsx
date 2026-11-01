import React, { useEffect } from "react";
import { Composer } from "./composer";
import type { IConversation } from "../../conversation/types";
import { Welcome } from "./welcome";
import { TransportBadge } from "./transport-badge";
import { Message } from "./message";
import { useDispatch, useSelector } from "../../store/hooks";
import { InfiniteLoader, Wait, IconButton, ButtonBase, Time, Avatar, Tooltip } from "src/components/ui";
import { getUserColor, toThumb } from "src/helpers/name";
import { isValid } from "date-fns";
import { useLoadingBar } from "react-top-loading-bar";

import * as notificationAction from "../../notification/action";
import {
  Close as CloseIcon,
  Delete as DeleteIcon,
  FileCopy as CopyIcon,
  SelectAll as SelectAllIcon,
  CallOutlined as CallIcon,
  InfoOutlined as InfoIcon,
} from "src/components/icons";

import { useConfirm } from "src/components/dialog";
import { useNavigate } from "react-router";
import { fetchNextMessages, sendMessage, updateSeen } from "../service";
import { useFreshMessages, useScrollToBottom } from "../hooks";
import * as call from "../../call/service";
import { messageActions, NO_MESSAGES } from "../redux/message-slice";
import { conversationActions } from "src/conversation/redux/conversation-slice";
import { fetchConversationThunk } from "src/conversation/redux/thunk";
import { removeMessages } from "../redux/message-thunk";
import { selectHasSelection, selectionActions, selectSelectedIds } from "../redux/selection-slice";

const NEAR_BOTTOM = 160;
const MAX_LOADED_MESSAGES = 300;
const MESSAGES_KEPT_AT_BOTTOM = 100;

interface HeadingProps {
  conversation: IConversation;
}

export function Heading({ conversation }: HeadingProps) {
  const confirm = useConfirm();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const messages = useSelector((state) => state.message[conversation._id] ?? NO_MESSAGES);
  const selectedIds = useSelector(selectSelectedIds);

  const handleClearSelection = React.useCallback(() => {
    dispatch(selectionActions.clear());
  }, [dispatch]);

  const handleSelectAll = React.useCallback(() => {
    const ids = messages.filter((m) => m.type !== "info" && m._id).map((m) => m._id!);
    dispatch(selectionActions.selectAll({ conversationId: conversation._id, ids }));
  }, [dispatch, messages, conversation._id]);

  const handleCopySelected = React.useCallback(() => {
    const selected = new Set(selectedIds);
    const text = messages
      .filter((m) => m._id && selected.has(m._id))
      .reverse()
      .map((m) => m.text)
      .join("\n");
    navigator.clipboard.writeText(text).then(handleClearSelection);
  }, [selectedIds, messages, handleClearSelection]);

  const handleDetail = React.useCallback(() => {
    navigate(`/${conversation?._id}/details`);
  }, [navigate, conversation?._id]);

  const handleDeleteSelected = React.useCallback(async () => {
    confirm("Only your messages will be deleted, sure to continue?", async () => {
      await dispatch(removeMessages({ conversationId: conversation._id, ids: selectedIds }));
      handleClearSelection();
    });
  }, [confirm, dispatch, conversation._id, selectedIds, handleClearSelection]);

  const handleCall = React.useCallback(() => {
    call.make(conversation?._id);
  }, [conversation?._id]);

  if (selectedIds.length) {
    return (
      <div className="flex items-center gap-1">
        <IconButton onClick={handleClearSelection} aria-label="Clear selection">
          <CloseIcon />
        </IconButton>
        <span className="flex-1 font-semibold">{selectedIds.length} selected</span>
        <IconButton onClick={handleSelectAll} title="Select all">
          <SelectAllIcon />
        </IconButton>
        <IconButton onClick={handleCopySelected} title="Copy">
          <CopyIcon />
        </IconButton>
        <IconButton onClick={handleDeleteSelected} title="Delete" className="text-danger!">
          <DeleteIcon />
        </IconButton>
      </div>
    );
  }

  const user = conversation.user;
  if (!conversation.isGroup && !user) {
    return null;
  }
  const name = conversation.isGroup ? conversation.name || "Unnamed group" : user!.name;
  const avatarId = conversation.isGroup ? conversation._id : user!._id;

  let status: React.ReactNode = null;
  if (conversation.typing) {
    status = <Wait className="font-semibold text-primary">{conversation.typing}</Wait>;
  } else if (conversation.isGroup) {
    status = "Group";
  } else if (user!.isOnline) {
    status = <span className="font-semibold text-online">Online</span>;
  } else if (user!.lastSeen && isValid(user!.lastSeen)) {
    status = (
      <>
        Last seen <Time value={user!.lastSeen} />
      </>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <ButtonBase
        component="div"
        onClick={handleDetail}
        className="flex! min-w-0 flex-1 justify-start! gap-3 rounded-xl! px-2! py-1.5! text-left"
      >
        <span className="relative shrink-0">
          <Avatar
            src={conversation.isGroup ? undefined : user!.avatar}
            style={{ backgroundColor: getUserColor(avatarId) }}
            className="size-10!"
          >
            {toThumb({ name })}
          </Avatar>
          {!conversation.isGroup && user!.isOnline && (
            <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface bg-online" />
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold leading-tight text-ink">{name}</span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted">
            {status && <span className="truncate">{status}</span>}
            <TransportBadge conversation={conversation} />
          </span>
        </span>
      </ButtonBase>
      {!conversation.isGroup && (
        <Tooltip title="Voice call">
          <IconButton onClick={handleCall} aria-label="Voice call" className="text-muted! hover:text-primary!">
            <CallIcon />
          </IconButton>
        </Tooltip>
      )}
      <Tooltip title="Details">
        <IconButton onClick={handleDetail} aria-label="Conversation details" className="text-muted! hover:text-primary!">
          <InfoIcon />
        </IconButton>
      </Tooltip>
    </div>
  );
}

interface IProps {
  conversation: IConversation;
}

export function Chat({ conversation }: IProps) {
  const dispatch = useDispatch();
  const hasSelection = useSelector(selectHasSelection);
  const loader = useLoadingBar();
  const messages = useSelector((state) => state.message[conversation._id] ?? NO_MESSAGES);
  const [ref, scroll] = useScrollToBottom();
  const fresh = useFreshMessages(conversation._id, messages !== NO_MESSAGES, messages);
  const freshIds = new Set(fresh.map((m) => m._id));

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

  function handleBottom() {
    if (messages.length > MAX_LOADED_MESSAGES && !hasSelection) {
      dispatch(messageActions.trim({ conversationId: conversation._id, keep: MESSAGES_KEPT_AT_BOTTOM }));
    }
  }

  function handleSend(message: string) {
    sendMessage(conversation, { text: message });
  }

  useEffect(() => {
    if (!fresh.length) {
      return;
    }
    const isNearBottom = !ref.current || Math.abs(ref.current.scrollTop) < NEAR_BOTTOM;
    if (isNearBottom || fresh.some((m) => m.isAuthor)) {
      scroll();
    }
  }, [fresh[0]?._id]);

  useEffect(() => {
    dispatch(fetchConversationThunk(conversation._id));
    setActiveConversation();
    updateSeen(conversation);
    return () => {
      dispatch(conversationActions.set({ active: undefined }));
      dispatch(selectionActions.clear());
    };
  }, [conversation._id]);

  return (
    <>
      <InfiniteLoader
        ref={ref}
        threshold={30}
        onNext={handleNext}
        onBottom={handleBottom}
        className="chat-canvas relative flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-none pt-4 pb-3"
      >
        {messages.map((message) => (
          <Message key={message._id} message={message} animate={freshIds.has(message._id)} />
        ))}
        {!conversation.isGroup && !conversation.user && <Welcome conversation={conversation} />}
      </InfiniteLoader>
      <div className="flex-none border-t border-line bg-surface">
        <Composer conversation={conversation} onSend={handleSend} />
      </div>
    </>
  );
}
