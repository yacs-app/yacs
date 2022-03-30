import * as React from "react";
import "./composer.scss";
import SendIcon from "@material-ui/icons/Send";
import CloseIcon from "@material-ui/icons/Close";
import IconButton from "@material-ui/core/IconButton";
import TextareaAutosize from "@material-ui/core/TextareaAutosize";
import { isMobile } from "../../device";
import { IConversation } from "../../conversation/types";
import styled from "styled-components";
import { useDispatch } from "react-redux";
import * as conversationAction from "../../conversation/conversation.action";
import CSSTransition from "react-transition-group/CSSTransition";
import FileUpload from "./FileUpload";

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
        dispatch(conversationAction.update({ _id: props.conversation._id, reply: undefined }));
    };
    const handleClose = () => {
        focusInput();
        setOpen(false);
    };
    return (
        <CSSTransition timeout={300} onExited={removeReply} unmountOnExit classNames="tr-reply" in={isOpen}>
            <div style={{ overflow: "hidden" }}>
                <MessageBox>
                    <CloseButton onClick={handleClose}>
                        <CloseIcon />
                    </CloseButton>
                    {c.reply?.text}
                </MessageBox>
            </div>
        </CSSTransition>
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

    // eslint-disable-next-line class-methods-use-this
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
                        ref={(e) => (textInput = e)}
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
