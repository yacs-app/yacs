import store from "../index";
import { Types, CallStatus, ICallState } from "./types";
import Peer from "peerjs";
import { peerConfig } from "../../config";
import Axios from "axios";
import { IMessage, MessageStatus } from "../conversation/types";
import * as timer from "../../libs/timer";
import * as conversationAction from "../conversation/action";
import { socket, Events } from "../../socket";

const playStream = (stream: MediaStream) => {
    console.log(stream);
    const audio = new Audio();
    audio.srcObject = stream;
    // audio.src = URL.createObjectURL(stream);
    audio.play();
};

export const make = async (conversationId: string) => {
    store.dispatch({
        type: Types.SET,
        payload: {
            active: true,
            conversationId,
            type: "outgoing",
            status: CallStatus.CONNECTING
        }
    });
    try {
        const { data: message } = await Axios.post(`/api/conversations/${conversationId}/call`);
        store.dispatch({
            type: Types.SET,
            payload: {
                messageId: message._id
            }
        });
        store.dispatch(conversationAction.addMessage({ ...message, isAuthor: true, key: message._id }));
        const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const peer = new Peer(peerConfig);
        peer.on("error", (err) => {
            store.dispatch({
                type: Types.SET,
                payload: {
                    error: err.message
                }
            });
        });
        await timer.sleep(1000);
        const call = peer.call(message.conversationId, mediaStream);
        call.on("stream", (stream) => {
            if (stream.active) {
                playStream(stream);
                store.dispatch({
                    type: Types.STATUS,
                    payload: CallStatus.CONNECTED
                });
                startClock();
            }
            console.log("stream", stream.active);
        });

        console.log("calling start on ", message.conversationId);
        store.dispatch({
            type: Types.SET,
            payload: { call, peer }
        });

        call.on("close", () => {
            console.log("call closed");
            store.dispatch({
                type: Types.SET,
                payload: { active: false }
            });
        });
    } catch (err) {
        store.dispatch({
            type: Types.SET,
            payload: {
                error: err.message
            }
        });
    }
};

export const incoming = (message: IMessage) => {
    const peer = new Peer(message.conversationId, peerConfig);
    store.dispatch({
        type: Types.SET,
        payload: {
            peer
        }
    });
    peer.on("error", (err) => {
        console.log("peer", err);
    });
    console.log("opening peer", message.conversationId);
    peer.on("call", (call) => {
        console.log("getting call");
        askAnswer(message, call);
    });
};

const askAnswer = (message: IMessage, call: Peer.MediaConnection) => {
    store.dispatch({
        type: Types.SET,
        payload: {
            active: true,
            conversationId: message.conversationId,
            messageId: message._id,
            type: "incoming",
            status: CallStatus.CONNECTING,
            call
        }
    });
    call.on("close", () => {
        store.dispatch({
            type: Types.SET,
            payload: {
                active: false,
            }
        });
    });
    call.on("stream", (stream) => {
        if (stream.active) {
            playStream(stream);
        }
    });
};

export const handleAnswer = async () => {
    const callState = store.getState().call;
    callState.call!.answer(await navigator.mediaDevices.getUserMedia({ audio: true }));
    const call = callState.call!;
    call.on("stream", (stream) => {
        if (stream.active) {
            store.dispatch({
                type: Types.STATUS,
                payload: CallStatus.CONNECTED
            });
            startClock();
        }
    });
    await Axios.put(`/api/messages/${callState.messageId}`, { status: MessageStatus.ACCEPTED });
};

export const disconnect = async () => {
    const callState = store.getState().call;
    const call = callState.call;
    if (call) {
        console.log("disconnecting call");
        call.close();
    }
    if (callState.peer) {
        callState.peer.destroy();
    }
    const totalDuration = stopClock();
    store.dispatch({
        type: Types.SET,
        payload: { active: false }
    });
    socket.emit(Events.CALL_DISCONNECT, { messageId: callState.messageId, duration: totalDuration });
};

export const handleDisconnect = (paylaod: any) => {
    const callState = store.getState().call;
    const call = callState.call;
    console.log("disconnecting by user");
    if (call) {
        console.log("disconnecting call connection");
        call.close();
    }
    if (callState.peer) {
        console.log("Peer destorying");
        callState.peer.destroy();
    }
    stopClock();
    store.dispatch({
        type: Types.SET,
        payload: { active: false }
    });
};

export const decline = () => {

};

export const cancel = () => {
    disconnect();
};

let clockTimeout: any;
let duration = 0;
const startClock = () => {
    clockTimeout = setInterval(() => {
        store.dispatch({
            type: Types.SET,
            payload: { duration }
        });
        duration += 1;
    }, 1000);
};

const stopClock = () => {
    clearInterval(clockTimeout);
    const totalDuration = duration;
    duration = 0;
    store.dispatch({
        type: Types.SET,
        payload: { duration }
    });
    return totalDuration;
};
