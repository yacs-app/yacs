import * as React from "react";
import "./composer.scss";
import { isMobile } from "../../device";
import type { IConversation } from "../../conversation/types";
import styled from "@emotion/styled";
import { useDispatch } from "react-redux";
import * as conversationAction from "../../conversation/conversation.action";
import FileUpload from "./FileUpload";
import { TextareaAutosize, IconButton } from "ui";
import { Close as CloseIcon, Send as SendIcon } from "ui/icons";
import { motion, AnimatePresence } from "framer-motion";

interface IState {
    message: string;
}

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
        dispatch(conversationAction.update({ _id: props.conversation._id, reply: undefined }) as any);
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
class Composer extends React.Component<IProps, IState> {
    public state = {
        message: "",
    };

    public handleMessage = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        this.setState({ message: e.target.value });
        conversationAction.sendTyping(this.props.conversation._id, Boolean(e.target.value));
    };

    public handleKeyDown = (e: any) => {
        if (isMobile()) {
            return;
        }
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            this.handleSend();
        }
    };

    public handleSend = () => {
        const message = this.state.message.trim();
        if (!message) {
            this.focus();
            return;
        }
        this.props.onSend(this.state.message);
        this.setState({ message: "" });
        this.focus();
    };

    focus() {
        focusInput();
    }

    public render() {
        const c = this.props.conversation;
        return (
            <div>
                <ReplyMessage conversation={c} />
                <div className="composer">
                    <FileUpload conversation={c} />
                    <TextareaAutosize
                        ref={(e: any) => (textInput = e)}
                        placeholder="Write your message"
                        value={this.state.message}
                        onChange={this.handleMessage}
                        onKeyDown={this.handleKeyDown}
                        maxRows={5}
                    />
                    <div className="composer-action-container">
                        <IconButton color="primary" onClick={this.handleSend}>
                            <SendIcon />
                        </IconButton>
                    </div>
                </div>
            </div>
        );
    }
}

export default Composer;
