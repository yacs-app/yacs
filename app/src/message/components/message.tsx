import { memo, useMemo } from "react";
import classnames from "classnames";
import { useDispatch } from "react-redux";
import { SwipeableListItem } from "@sandstreamdev/react-swipeable-list";
import styled from "@emotion/styled";
import { focusInput } from "./composer";
import { useNavigate } from "react-router";
import { ShareFile } from "../../fileshare/components/share-file";
import { Tooltip, ButtonBase, Box, Time, LongPress } from "src/ui";
import {
  ErrorOutlined as ErrorIcon,
  Reply as ReplyIcon,
  ScheduleRounded as ScheduleIcon,
  DoneRounded as SentIcon,
  DoneAllRounded as DeliveredIcon,
} from "src/ui/icons";
import { useHint } from "./hint";
import Linkify from "linkify-react";
import type { IUser } from "../../user/types";
import { getUserColor } from "../../helpers/name";
import CallHistory from "../../call/components/call-history";
import { type IMessage, MessageStatus } from "../message-types";
import { Image } from "../../db/components/image";
import { conversationActions } from "src/conversation/redux/conversation-slice";

const MessageFooter = styled.div`
  font-size: 11px;
  font-weight: 500;
  color: var(--mui-palette-text-secondary);
  margin: 4px 4px 6px;
`;

const ParentMessage = styled.div`
  padding: 6px 10px;
  margin-bottom: 6px;
  border-radius: 10px;
  border-left: 3px solid var(--mui-palette-primary-main);
  background: color-mix(in srgb, currentColor 8%, transparent);
  font-size: 13px;
  opacity: 0.9;
  cursor: pointer;
  .is-author & {
    border-left-color: rgb(255 255 255 / 0.7);
  }
`;
interface AlertErrorProps {
  children: any;
}

function AlertError({ children }: AlertErrorProps) {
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
    <span className="text-danger">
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
export function renderMessageStatus(message: IMessage) {
  if (message._error) {
    return <AlertError>{message._error}</AlertError>;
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
      return <ScheduleIcon aria-label="sending" titleAccess="Sending" style={receiptStyle} />;
    case MessageStatus.SENT:
      return <SentIcon aria-label="sent" titleAccess="Sent" style={receiptStyle} />;
    case MessageStatus.DELIVERED:
      return <DeliveredIcon aria-label="delivered" titleAccess="Delivered" style={receiptStyle} />;
    case MessageStatus.SEEN:
      return (
        <DeliveredIcon
          aria-label="seen"
          titleAccess="Seen"
          style={{ ...receiptStyle, color: "var(--mui-palette-primary-main)" }}
        />
      );
  }
  return null;
}

const receiptStyle = { fontSize: 15, verticalAlign: "-3px", marginLeft: 2 };

function handleFocusMessage(id?: string) {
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
}

interface MessageContentProps {
  message: IMessage;
}

function MessageContent({ message }: MessageContentProps) {
  const history = useNavigate();
  function handleOpen() {
    if (message.status === MessageStatus.SENDING) {
      return;
    }
    history(`/${message.conversationId}/photos/${message._id}?path=${message.file}`);
  }
  if (message.type === "image") {
    return <Image onClick={handleOpen} alt={message.text} src={message.thumb} imageId={message._id!} style={{ maxWidth: 350 }} />;
  }

  if (message.type === "call") {
    return <CallHistory message={message} />;
  }
  return <Linkify options={{ target: "_blank" }}>{message.text}</Linkify>;
}

interface IMessageUserProps {
  user: IUser;
}

function MessageUser(props: IMessageUserProps) {
  const user = props.user;
  const color = useMemo(() => getUserColor(user._id), []);
  return (
    <div style={{ color }} className="mb-0.5 text-[13px] font-semibold">
      <ButtonBase className="!-mx-1 !rounded-md !px-1">{props.user.name}</ButtonBase>
    </div>
  );
}

function useSelectable(message: IMessage) {
  return useMemo(() => {
    if (message.type === "info") {
      return false;
    }
    if (message.status === MessageStatus.SENDING) {
      return false;
    }
    if ((message.type === "file" && message.status === MessageStatus.ACCEPTED) || message.status === MessageStatus.PROGRESS) {
      return false;
    }
    return true;
  }, [message.status]);
}

interface IMessageProps {
  message: IMessage;
  selected: Set<string>;
  onSelect: (id: string, is: boolean) => void;
}

export const Message = memo<IMessageProps>(function Message({ message, selected, onSelect }) {
  const dispatch = useDispatch();
  const hasSelection = Boolean(selected.size);
  const isSelected = message._id && selected.has(message._id);
  const label = useMemo(() => renderMessageStatus(message), [message.label, message.status, message._error]);
  const isSelectable = useSelectable(message);
  const hint = useHint(message);
  function handleReply() {
    dispatch(conversationActions.addReply(message));
    hint?.close();
    focusInput();
  }

  const className = classnames(message.type || "text", "chat-message-item", {
    "is-author": message.isAuthor,
    selected: isSelected,
  });

  function handleSelect() {
    if (!isSelectable) {
      return;
    }
    onSelect(message._id!, !isSelected);
    hint?.close();
  }

  return (
    <SwipeableListItem
      blockSwipe={!isSelectable}
      threshold={0.1}
      scrollStartThreshold={100}
      swipeRight={{
        content: (
          <div>
            Reply <ReplyIcon />
          </div>
        ),
        action: handleReply,
      }}
    >
      <LongPress onLongPress={handleSelect} disabled={!isSelectable}>
        <div
          style={{ userSelect: "none" }}
          id={message._id ?? message.key}
          onDoubleClick={handleSelect}
          onClick={hasSelection ? handleSelect : undefined}
          className={className}
        >
          <Tooltip arrow title={hint.title} open={hint.open} placement={hint.placement as any}>
            <Box className="chat-message-text">
              {message.user && <MessageUser user={message.user} />}
              {message.parent && (
                <ParentMessage onClick={() => handleFocusMessage(message.parent?._id)}>{message.parent.text}</ParentMessage>
              )}
              {message.type === "file" ? <ShareFile message={message} /> : <MessageContent message={message} />}
            </Box>
          </Tooltip>
          <MessageFooter>
            <Time value={message.createdAt} />
            {label && message.type !== "info" && <span> {label}</span>}
            {message.label && <div>{message.label}</div>}
          </MessageFooter>
        </div>
      </LongPress>
    </SwipeableListItem>
  );
});
