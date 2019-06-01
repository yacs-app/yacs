import * as React from "react";
import "./conversation.scss";
import Thumbnail from "./Thumbnail";
import { IUser } from "../store/user/types";
import { IConversation } from "../store/conversation/types";
import timeFormat from "../lib/timeFormat";
import Icon from "./Icon";

interface IConversationProps {
    conversation: IConversation;
    onSelect: () => void;
}

const CreateConversationButton = (props: any) => (
    <button {...props} className="btn-create-conversation"><Icon name="plus" /></button>
);

const Conversation = ({conversation, onSelect}: IConversationProps) => (
    <div className="conversation-list-item" onClick={onSelect}>
        <div>
            <Thumbnail size={50} user={conversation.user} />
        </div>
        <div>
            <div className="conversation-user">
                {conversation.user ? conversation.user.name : "Waiting for accept..."}
                {conversation.user && <div><small>{conversation.user.isOnline ? 'Online' : timeFormat(conversation.user.lastSeen)}</small></div>}
            </div>
            <div className="conversation-message">
                {conversation.messages.length > 0 ? conversation.messages[0].text : "No Message"}
            </div>
        </div>
    </div>
);

interface IProps {
    conversations: IConversation[];
    onAdd: (evt: React.MouseEvent) => void;
    onSelect: (c: IConversation) => void;
}

export default ({conversations, onAdd, onSelect}: IProps) => (
    <div className="conversations">
        <div className="header">YACS</div>
        <div className="conversation-list">{conversations.map((conversation) => <Conversation
            onSelect={() => onSelect(conversation)}
            key={conversation._id}
            conversation={conversation} />)}</div>
        <CreateConversationButton onClick={onAdd} />
    </div>
);
