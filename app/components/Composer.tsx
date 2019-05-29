import * as React from "react";
import "./composer.scss";
import Icon from "./Icon";

interface IState {
    message: string;
}

interface IProps {
    onSend: (message: string) => void;
    isTyping: boolean;
}

class Composer extends React.Component<IProps, IState> {
    public state = {
        message: "",
    };

    private txtInput: HTMLTextAreaElement | null = null;

    public handleMessage = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        this.setState({ message: e.target.value });
    }

    public handleSend = (e: React.MouseEvent) => {
        this.props.onSend(this.state.message);
        this.setState({message: ""});
        if (this.txtInput) {
            this.txtInput.focus();
        }
    }

    public componentDidMount() {
        if (this.txtInput) {
            this.txtInput.focus();
        }
    }

    public render() {
        return (
            <div>
                { this.props.isTyping && <small style={{padding: '0 15px'}}>Typing ...</small> }
                <div className="composer">
                    <div className="composer-input-container">
                        <div className="composer-input-shadow">{this.state.message}<br /></div>
                        <textarea
                            ref={txt => this.txtInput = txt}
                            onChange={this.handleMessage}
                            className="composer-input"
                            value={this.state.message}
                            placeholder="Write your message"
                        />
                    </div>
                    <div className="composer-action-container">
                        <button className="btn-send" onClick={this.handleSend}><Icon name={"paper-plane"} /></button>
                    </div>
                </div>
            </div>
        );
    }
}

export default Composer;