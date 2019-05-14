import * as React from "react";
import "./composer.scss";
import Icon from "./Icon";

interface IState {
    message: string;
}

interface IProps {
    onSend: (message: string) => void;
}

class Composer extends React.Component<IProps, IState> {
    public state = {
        message: "",
    };

    public handleMessage = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        this.setState({ message: e.target.value });
    }

    public handleSend = (e: React.MouseEvent) => {
        this.props.onSend(this.state.message);
        this.setState({message: ""});
    }

    public render() {
        return (
            <div className="composer">
                <div className="composer-input-container">
                    <div className="composer-input-shadow">{this.state.message}<br /></div>
                    <textarea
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
        );
    }
}

export default Composer;