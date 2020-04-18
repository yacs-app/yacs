import * as React from "react";
import "./composer.scss";

import SendIcon from "@material-ui/icons/Send"
import CloseIcon from "@material-ui/icons/Close";
import IconButton from "@material-ui/core/IconButton";
import { isMobile } from "../device";
import { IConversation } from "../store/conversation/types";
import styled from "styled-components";
import { useDispatch } from "react-redux";
import * as conversationAction from "../store/conversation/action";

interface IState {
    message: string;
}



let textInput:any = null;
export const focusInput = () => {
    if(!textInput) {
        return;
    }
    textInput.focus();
}

interface IProps {
    conversation: IConversation;
    onSend: (message: string) => void;
    isTyping: boolean;
}

const MessageBox = styled.div`
    padding: 15px;
    border-top: 2px solid teal;
    position: relative;
    padding-right: 30px;
`;

const CloseButton = styled(IconButton)`
    position: absolute !important;
    top: 0;
    right: 0;
`;


const ReplyMessage = (props: any) => {
    const dispatch = useDispatch();
    const handleClose = () => {
        dispatch(conversationAction.update({_id: props.conversation._id, reply: undefined}))
    } 
    return (
        <MessageBox>
            <CloseButton onClick={handleClose}><CloseIcon /></CloseButton>
            {props.children.text}
        </MessageBox>
    )
}

class Composer extends React.Component<IProps, IState> {
    public state = {
        message: "",
    };

    private txtInput: HTMLTextAreaElement | null = null;

    public handleMessage = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        this.setState({ message: e.target.value });
    }
    
    public handleKeyDown = (e: any) => {
        if (isMobile()) {
            return;
        }
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            return this.handleSend();
        }
    }
    
    public handleSend = () => {
        const message = this.state.message.trim();
        if (!message) {
            this.focus();
            return null;
        }
        this.props.onSend(this.state.message);
        this.setState({message: ""});
        this.focus()
    }

    public componentDidMount() {
    //    this.focus();
    }
    
    focus() {
       focusInput();
    }

    public render() {
        const c = this.props.conversation;
        return (
            <div>
                {c.reply && <ReplyMessage conversation={c}>{c.reply}</ReplyMessage>}
                { this.props.isTyping && <small style={{padding: '0 15px'}}>Typing ...</small> }
                <div className="composer">
                    <div className="composer-input-container">
                        <div className="composer-input-shadow">{this.state.message}<br /></div>
                        <textarea
                            ref={txt => textInput = txt}
                            onChange={this.handleMessage}
                            className="composer-input"
                            value={this.state.message}
                            placeholder="Write your message"
                            onKeyDown={this.handleKeyDown}
                        />
                    </div>
                    <div className="composer-action-container">
                        <IconButton color="primary" onClick={this.handleSend}><SendIcon /></IconButton>
                    </div>
                </div>
            </div>
        );
    }
}

export default Composer;