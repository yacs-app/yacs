import store from "../index";
import { Types, CallStatus, ICallState } from "./types";
import Peer from "peerjs";
import { peerConfig } from "../../config";
import Axios from "axios";
import { IMessage, MessageStatus } from "../conversation/types";
import * as timer from "../../libs/timer";
import * as conversationAction from "../conversation/action";
import { socket, Events } from "../../socket";
import * as ringtone from "../../libs/ringtone";
import { CallEvent } from "dto/lib/events";

const playStream = (stream: MediaStream) => {
    const audio = new Audio();
    audio.srcObject = stream;
    audio.play();
};

const getAudioStream = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return null;
    }
    try {
        return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    } catch (err) {
        return null;
    }
};

const stopAudioTrack = (stream: MediaStream) => {
    const tracks = stream.getAudioTracks();
    if (tracks[0]) {
        tracks[0].stop();
    }
};

const setCallState = (payload: Partial<ICallState>) => {
    store.dispatch({
        type: Types.SET,
        payload,
    });
};

let localStream: MediaStream | null;
let remoteStream: MediaStream | null;

export const make = async (conversationId: string) => {
    ringtone.playDialTone();
    store.dispatch({
        type: Types.SET,
        payload: {
            active: true,
            conversationId,
            type: "outgoing",
            status: CallStatus.CONNECTING,
        },
    });
    try {
        const { data: message } = await Axios.post(`/api/conversations/${conversationId}/call`);
        store.dispatch({
            type: Types.SET,
            payload: {
                messageId: message._id,
            },
        });
        store.dispatch(conversationAction.addMessage({ ...message, isAuthor: true, key: message._id }));
        const peer = new Peer(peerConfig);
        peer.on("error", (err) => {
            store.dispatch({
                type: Types.SET,
                payload: {
                    error: err.message,
                },
            });
        });
        await timer.sleep(1000);
        localStream = await getAudioStream();
        if (!localStream) {
            setCallState({ error: "Call not supported" });
            return;
        }
        const call = peer.call(message.conversationId, localStream);
        call.on("stream", (stream) => {
            remoteStream = stream;
            if (stream.active) {
                playStream(stream);
            }
            console.log("stream", stream.active);
        });

        console.log("calling start on ", message.conversationId);
        store.dispatch({
            type: Types.SET,
            payload: { call, peer },
        });

        call.on("close", () => {
            console.log("call closed");
            store.dispatch({
                type: Types.SET,
                payload: { active: false },
            });
            console.log("destroying peer on close");
            peer.destroy();
        });
    } catch (err: any) {
        store.dispatch({
            type: Types.SET,
            payload: {
                error: err.message,
            },
        });
    }
};

export const incoming = (message: IMessage) => {
    const peer = new Peer(message.conversationId, peerConfig);
    store.dispatch({
        type: Types.SET,
        payload: {
            peer,
        },
    });
    peer.on("error", (err) => {
        console.log("peer", err);
    });
    console.log("opening peer", message.conversationId);
    peer.on("call", (call) => {
        console.log("getting call");
        askAnswer(message, call, peer);
    });
};

const askAnswer = (message: IMessage, call: Peer.MediaConnection, peer: Peer) => {
    ringtone.play();
    store.dispatch({
        type: Types.SET,
        payload: {
            active: true,
            conversationId: message.conversationId,
            messageId: message._id,
            type: "incoming",
            status: CallStatus.CONNECTING,
            call,
        },
    });

    call.on("close", () => {
        store.dispatch({
            type: Types.SET,
            payload: {
                active: false,
            },
        });
        peer.destroy();
    });

    call.on("stream", (stream) => {
        remoteStream = stream;
        if (stream.active) {
            playStream(stream);
        }
    });
};

export const answer = async () => {
    ringtone.stop();
    const callState = store.getState().call;
    localStream = await getAudioStream();
    const call = callState.call!;
    call.answer(localStream || undefined);
    store.dispatch({
        type: Types.STATUS,
        payload: CallStatus.CONNECTED,
    });
    startClock();
    updateConnectedHistory();
    socket.emit(CallEvent.ANSWER, { messageId: callState.messageId });
};

interface IAnswerPayload {
    messageId: string;
    conversation: string;
}
export const handleAnswer = (payload: IAnswerPayload) => {
    ringtone.stopDialTone();
    console.log("Answering");
    store.dispatch({
        type: Types.STATUS,
        payload: CallStatus.CONNECTED,
    });
    updateConnectedHistory();
    startClock();
};

export const disconnect = async () => {
    const callState = store.getState().call;
    ringtone.stop();
    ringtone.stopDialTone();
    const call = callState.call;
    if (call) {
        call.close();
    }
    if (callState.peer) {
        callState.peer.destroy();
    }
    const totalDuration = stopClock();
    updateDurationHistory(totalDuration);
    store.dispatch({
        type: Types.SET,
        payload: { active: false, error: undefined },
    });
    if (localStream) {
        stopAudioTrack(localStream);
    }
    localStream = null;
    remoteStream = null;
    socket.emit(Events.CALL_DISCONNECT, { messageId: callState.messageId, duration: totalDuration });
};

export const handleDisconnect = (paylaod: any) => {
    ringtone.stop();
    ringtone.stopDialTone();
    const callState = store.getState().call;
    const call = callState.call;
    if (call) {
        call.close();
    }
    if (callState.peer) {
        callState.peer.destroy();
    }
    const d = stopClock();
    updateDurationHistory(d);
    store.dispatch({
        type: Types.SET,
        payload: { active: false, error: undefined },
    });
    if (localStream) {
        stopAudioTrack(localStream);
    }
    localStream = null;
    remoteStream = null;
};

export const decline = () => {};

export const cancel = () => {
    disconnect();
};

let clockTimeout: any;
let duration = 0;
const startClock = () => {
    clockTimeout = setInterval(() => {
        store.dispatch({
            type: Types.SET,
            payload: { duration },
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
        payload: { duration },
    });
    return totalDuration;
};

const updateDurationHistory = (d: number) => {
    const callState = store.getState().call;
    store.dispatch(
        conversationAction.updateMessage({
            _id: callState.messageId!,
            conversationId: callState.conversationId!,
            size: d,
        } as any)
    );
};

const updateConnectedHistory = () => {
    const callState = store.getState().call;
    store.dispatch(
        conversationAction.updateMessage({
            _id: callState.messageId!,
            conversationId: callState.conversationId!,
            status: MessageStatus.ACCEPTED,
        } as any)
    );
};
