import * as React from "react";
import { isMobile } from "../../device";
import type { IConversation } from "../../conversation/types";
import styled from "@emotion/styled";
import { useDispatch } from "react-redux";
import { FileUpload } from "./file-upload";
import { TextareaAutosize, IconButton } from "@yacs/ui";
import { Close as CloseIcon, Send as SendIcon } from "@yacs/ui/icons";
import { motion, AnimatePresence } from "framer-motion";
import { conversationActions } from "src/conversation/redux/conversation-slice";
import { sendTyping } from "src/conversation/conversation-service";
import { compose } from "./composer.style";

let textInput: any = null;
export const focusInput = () => {
  if (!textInput) {
    return;
  }
  textInput.focus();
};

const MessageBox = styled.div`
  padding: 15px;
  border-top: 2px solid teal;
  position: relative;
  padding-right: 48px;
  word-wrap: break-word;
  background: #e0e0e0;
`;

const CloseButton = styled(IconButton)`
  position: absolute !important;
  top: 0;
  right: 0;
`;

const ReplyMessage = (props: any) => {
  const c = props.conversation;
  const dispatch = useDispatch();
  const [isOpen, setOpen] = React.useState(false);
  React.useEffect(() => {
    setOpen(Boolean(c.reply));
  }, [c.reply]);

  const removeReply = () => {
    dispatch(conversationActions.update({ _id: props.conversation._id, reply: undefined }));
  };
  const handleClose = () => {
    focusInput();
    setOpen(false);
  };
  return (
    <AnimatePresence onExitComplete={removeReply}>
      {isOpen && c.reply && (
        <motion.div initial={{ maxHeight: 0 }} exit={{ maxHeight: 0 }} animate={{ maxHeight: 100 }}>
          <div style={{ overflow: "hidden" }}>
            <MessageBox>
              <CloseButton onClick={handleClose}>
                <CloseIcon />
              </CloseButton>
              {c.reply.text}
            </MessageBox>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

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
      <div css={compose}>
        <FileUpload conversation={conversation} />
        <TextareaAutosize
          ref={(e: any) => (textInput = e)}
          placeholder="Write your message"
          value={message}
          onChange={handleMessage}
          onKeyDown={handleKeyDown}
          maxRows={5}
        />
        <div className="composer-action-container">
          <IconButton color="primary" onClick={handleSend}>
            <SendIcon />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
