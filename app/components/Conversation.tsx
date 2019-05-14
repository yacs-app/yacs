import * as React from "react";
import "./conversation.scss";
import Thumbnail from "./Thumbnail";
import { UserInterface } from "../store/user/types";
import { ConversationInterface } from "../store/conversation/types";
import Icon from "./Icon";

interface ConversationPropsInterface {
    conversation: ConversationInterface;
}

const CreateConversationButton = (props: any) => (
    <button {...props} className="btn-create-conversation"><Icon name="plus" /></button>
)

const Conversation = ({conversation}: ConversationPropsInterface) => (
    <div className="conversation-list-item">
        <div>
            <Thumbnail size={50} user={conversation.user} />
        </div>
        <div>
            <div className="conversation-user">{conversation.user.name}</div>
            <div className="conversation-message">{conversation.messages.length > 0 ? conversation.messages[0].text : 'No message'}</div>
        </div>
    </div>
);

interface PropsInterface {
    conversations: ConversationInterface[];
    onAdd: (evt: React.MouseEvent) => void;
}

export default ({conversations, onAdd}: PropsInterface) => (
    <div className="conversations">
        <div className="header">YACS</div>
        <div className="conversation-list">{conversations.map(conversation => <Conversation key={conversation._id} conversation={conversation} />)}</div>
        <CreateConversationButton onClick={onAdd} />
    </div>
);
