import { memo, useMemo, useState } from "react";
import { m, useReducedMotion, type Transition } from "framer-motion";
import { useDispatch, useSelector } from "src/store/hooks";
import { selectHasSelection, selectIsSelected, selectionActions } from "../redux/selection-slice";
import { SwipeableListItem } from "@sandstreamdev/react-swipeable-list";
import { focusInput } from "./composer";
import { ShareFile } from "../../fileshare/components/share-file";
import { Tooltip, ButtonBase, Time, LongPress, cn } from "src/components/ui";
import {
  ErrorOutlined as ErrorIcon,
  Reply as ReplyIcon,
  ScheduleRounded as ScheduleIcon,
  DoneRounded as SentIcon,
  DoneAllRounded as DeliveredIcon,
} from "src/components/icons";
import { useHint } from "./hint";
import Linkify from "linkify-react";
import type { IUser } from "../../user/types";
import { getUserColor } from "../../helpers/name";
import { CallHistory, useIsMissedCall } from "../../call/components/call-history";
import { type IMessage, MessageStatus } from "../types";
import { Image } from "../../db/components/image";
import { PhotoModal } from "./photo";
import { conversationActions } from "src/conversation/redux/conversation-slice";

const THUMB_WIDTH = 250;
const THUMB_HEIGHT = 200;

const ENTER_EASE = [0.22, 1, 0.36, 1] as const;
const growTransition: Transition = { height: { duration: 0.24, ease: ENTER_EASE }, opacity: { duration: 0.16 } };
const popTransition: Transition = { duration: 0.24, ease: ENTER_EASE };

function bubbleOrigin(message: IMessage) {
  if (message.type === "info") {
    return "50% 100%";
  }
  return message.isAuthor ? "100% 100%" : "0% 100%";
}

function itemClassName(message: IMessage, isSelected: boolean) {
  return cn(
    "@container relative overflow-x-clip whitespace-pre-wrap wrap-break-word px-4 transition-colors duration-200 [&.highlight]:bg-primary/12",
    message.type === "info" ? "py-2.5 text-center" : "py-[3px]",
    message.type === "image" && "[&_.swipeable-list-item]:max-w-[75%]",
    { "text-right": message.isAuthor && message.type !== "info", "bg-primary/12": isSelected },
  );
}

function bubbleClassName(message: IMessage, isMissedCall: boolean) {
  if (message.type === "info") {
    return "inline-block rounded-full bg-slate-900/6 px-3 py-1 text-xs font-medium text-muted";
  }
  const isOwnText = message.isAuthor && message.type !== "file" && !isMissedCall;
  return cn(
    "inline-block max-w-full rounded-[18px] text-[14.5px] leading-[1.45] transition-opacity duration-300",
    message.status === MessageStatus.SENDING && "opacity-70",
    message.type === "image" ? "p-1 [&_img]:block [&_img]:rounded-[14px]" : "px-3.5 py-[9px]",
    isOwnText ? "bg-linear-135 from-teal-500 to-primary text-white [&_a]:text-inherit" : "bg-surface text-ink",
    message.isAuthor
      ? "rounded-br-md text-left shadow-[0_4px_12px_-6px_rgb(13_148_136/0.6)]"
      : "rounded-bl-md shadow-[0_1px_2px_rgb(15_23_42/0.06),0_0_0_1px_rgb(15_23_42/0.04)]",
    isMissedCall && "bg-red-50 text-red-900 shadow-none ring-1 ring-red-200",
  );
}
interface AlertErrorProps {
  children: unknown;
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
  const [modalOpen, setModalOpen] = useState(false);

  if (message.type === "image") {
    return (
      <>
        <Image
          onClick={() => setModalOpen(true)}
          draggable={false}
          alt={message.text}
          src={message.file}
          imageId={message._id}
          conversationId={message.conversationId}
          width={THUMB_WIDTH}
          height={THUMB_HEIGHT}
          loading="lazy"
          decoding="async"
          className="h-auto max-h-[70vh] w-[60cqw] cursor-pointer bg-black/5 object-cover transition-opacity hover:opacity-95"
        />
        {modalOpen && <PhotoModal open={modalOpen} onClose={() => setModalOpen(false)} message={message} />}
      </>
    );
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
      <ButtonBase className="-mx-1! rounded-md! px-1!">{props.user.name}</ButtonBase>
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
  animate?: boolean;
}

export const Message = memo<IMessageProps>(function Message({ message, animate = false }) {
  const [isEntering, setEntering] = useState(animate);
  const reduceMotion = useReducedMotion();
  const [isAnimated] = useState(animate && !reduceMotion);
  const dispatch = useDispatch();
  const isSelected = useSelector((state) => selectIsSelected(state, message._id));
  const hasSelection = useSelector(selectHasSelection);
  const isMissedCall = useIsMissedCall(message);
  const label = useMemo(() => renderMessageStatus(message), [message.label, message.status, message._error]);
  const isSelectable = useSelectable(message);
  const hint = useHint(message);
  function handleReply() {
    dispatch(conversationActions.addReply(message));
    hint?.close();
    focusInput();
  }

  function handleSelect() {
    if (!isSelectable) {
      return;
    }
    dispatch(selectionActions.toggle({ conversationId: message.conversationId, id: message._id! }));
    hint?.close();
  }

  const bubble = (
    <div className={bubbleClassName(message, isMissedCall)}>
      {message.user && <MessageUser user={message.user} />}
      {message.parent && (
        <div
          onClick={() => handleFocusMessage(message.parent?._id)}
          className={cn(
            "mb-1.5 line-clamp-2 cursor-pointer rounded-[10px] border-l-3 px-2.5 py-1.5 text-[13px] transition-colors",
            message.isAuthor && message.type !== "file"
              ? "border-primary-dark bg-surface/95 text-muted shadow-sm hover:bg-surface"
              : "border-primary bg-primary/8 text-muted hover:bg-primary/12",
          )}
        >
          {message.parent.text}
        </div>
      )}
      {message.type === "file" ? <ShareFile message={message} /> : <MessageContent message={message} />}
    </div>
  );

  const anchoredBubble = hint.open ? (
    <Tooltip arrow title={hint.title} open placement={hint.placement}>
      {bubble}
    </Tooltip>
  ) : (
    bubble
  );

  const content = (
    <LongPress onLongPress={handleSelect} disabled={!isSelectable}>
      <div
        style={{ userSelect: "none" }}
        id={message._id}
        onDoubleClick={handleSelect}
        onClick={hasSelection ? handleSelect : undefined}
        className={itemClassName(message, isSelected)}
      >
        <SwipeableListItem
          blockSwipe={!isSelectable}
          threshold={0.25}
          scrollStartThreshold={100}
          swipeRight={{
            content: <ReplyIcon fontSize="small" />,
            action: handleReply,
          }}
        >
          {anchoredBubble}
        </SwipeableListItem>
        <div className="mx-1 mt-1 mb-1.5 text-[11px] font-medium text-muted">
          <Time value={message.createdAt} />
          {label && message.type !== "info" && <span> {label}</span>}
          {message.label && <div>{message.label}</div>}
        </div>
      </div>
    </LongPress>
  );

  if (!isAnimated) {
    return <div className="message-row shrink-0">{content}</div>;
  }
  return (
    <m.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      transition={growTransition}
      onAnimationComplete={() => setEntering(false)}
      className={cn("message-row shrink-0", { "overflow-hidden": isEntering })}
    >
      <m.div
        initial={{ y: 14, scale: 0.92 }}
        animate={{ y: 0, scale: 1 }}
        transition={popTransition}
        style={{ transformOrigin: bubbleOrigin(message) }}
      >
        {content}
      </m.div>
    </m.div>
  );
});
