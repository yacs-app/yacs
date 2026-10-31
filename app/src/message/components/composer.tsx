import * as React from "react";
import { isMobile } from "../../device";
import type { IConversation } from "../../conversation/types";
import classnames from "classnames";
import { useDispatch } from "src/store/hooks";
import { FileUpload } from "./file-upload";
import { TextareaAutosize, IconButton } from "src/components/ui";
import { CloseRounded as CloseIcon, SendRounded as SendIcon, ReplyRounded as ReplyIcon } from "src/components/icons";
import { m, AnimatePresence } from "framer-motion";
import { conversationActions } from "src/conversation/redux/conversation-slice";
import { sendTyping } from "src/conversation/conversation-service";

let textInput: any = null;
export function focusInput() {
  if (!textInput) {
    return;
  }
  textInput.focus();
}

function ReplyMessage(props: any) {
  const c = props.conversation;
  const dispatch = useDispatch();
  const [isOpen, setOpen] = React.useState(false);
  React.useEffect(() => {
    setOpen(Boolean(c.reply));
  }, [c.reply]);

  function removeReply() {
    dispatch(conversationActions.update({ _id: props.conversation._id, reply: undefined }));
  }
  function handleClose() {
    focusInput();
    setOpen(false);
  }
  return (
    <AnimatePresence onExitComplete={removeReply}>
      {isOpen && c.reply && (
        <m.div initial={{ maxHeight: 0 }} exit={{ maxHeight: 0 }} animate={{ maxHeight: 100 }}>
          <div style={{ overflow: "hidden" }}>
            <div className="flex items-start gap-3 px-4 pt-3">
              <div className="min-w-0 flex-1 rounded-xl border-l-[3px] border-primary bg-canvas px-3 py-2">
                <div className="flex items-center gap-1 text-xs font-semibold text-primary">
                  <ReplyIcon style={{ fontSize: 14 }} /> Replying to
                </div>
                <div className="mt-0.5 line-clamp-2 break-words text-[13px] text-muted">{c.reply.text}</div>
              </div>
              <IconButton size="small" onClick={handleClose} aria-label="Cancel reply">
                <CloseIcon fontSize="small" />
              </IconButton>
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

interface IProps {
  conversation: IConversation;
  onSend: (message: string) => void;
}
export function Composer({ conversation, onSend }: IProps) {
  const [message, setMessage] = React.useState("");

  const handleMessage = React.useCallback(
    (e: any) => {
      e.preventDefault();
      e.stopPropagation();
      const value = e.target.value;
      setMessage(value);
      sendTyping(conversation._id, Boolean(value));
    },
    [conversation._id],
  );

  const hasText = Boolean(message.trim());

  const handleSend = React.useCallback(() => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      focusInput();
      return;
    }
    onSend(message);
    setMessage("");
    focusInput();
  }, [message, onSend]);

  const handleKeyDown = React.useCallback(
    (e: any) => {
      if (isMobile()) {
        return;
      }
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  return (
    <div>
      <ReplyMessage conversation={conversation} />
      <div className="flex items-end gap-2 px-3 py-2.5">
        <div className="flex min-h-11 flex-1 items-end gap-1 rounded-[22px] bg-canvas py-0.5 pl-1.5 pr-3 transition-shadow focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/30">
          <div className="flex h-10 items-center">
            <FileUpload conversation={conversation} />
          </div>
          <TextareaAutosize
            ref={(e: any) => (textInput = e)}
            placeholder="Write a message…"
            aria-label="Message"
            value={message}
            onChange={handleMessage}
            onKeyDown={handleKeyDown}
            maxRows={5}
            className="block w-full flex-1 resize-none border-none bg-transparent py-2 font-[inherit] text-[15px] leading-6 text-ink outline-none placeholder:text-muted"
          />
        </div>
        <IconButton
          onClick={handleSend}
          aria-label="Send message"
          className={classnames(
            "size-11! shrink-0 transition-all",
            hasText
              ? "bg-primary! text-white! shadow-[0_6px_16px_-6px_rgb(13_148_136/0.7)] hover:bg-primary-dark!"
              : "bg-canvas! text-muted!",
          )}
        >
          <SendIcon fontSize="small" className="translate-x-px" />
        </IconButton>
      </div>
    </div>
  );
}
