import * as React from "react";
import "./composer.scss";

import { IconButton } from "@material-ui/core";
import SendIcon from "@material-ui/icons/Send"
import { isMobile } from "../device";

interface IState {
    message: string;
}

interface IProps {
    onSend: (message: string) => void;
    isTyping: boolean;
}

let textInput:any = null;
export const focusInput = () => {
    if(!textInput) {
        return;
    }
    textInput.focus();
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
       this.focus();
    }
    
    focus() {
       focusInput();
    }

    public render() {
        return (
            <div>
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