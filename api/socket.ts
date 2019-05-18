import Conversation from "./models/Conversation";
import Message from "./models/Message";
import { Socket } from "socket.io";

let io: any = null;
export default (sockio: any) => {
    io = sockio;
    io.on("connect", handleConnect);
};

const handleConnect = (socket: any) => {
    socket.join(socket.user._id);
    console.log('connected', socket.id)
    socket.on("message", (message: any, ack: any) => {
        handleMessage(socket, message, ack);
    });
};

const handleMessage = async (socket: any, payload: any, ack: any) => {
    const conversation = await Conversation.findOne({ _id: payload.conversation_id, users_id: socket.user._id });
    if (!conversation) {
        return;
    }
    const message = await Message.create({
        conversation_id: conversation._id,
        text: payload.text,
        user_id: socket.user._id
    });
    console.log(message);
    ack({ ...message.toObject(), isAuthor: true });
    const receiverId = conversation.users_id.find( (id) => id.toString() !== socket.user._id.toString() );
    io.to(receiverId).emit("message", message);
};
