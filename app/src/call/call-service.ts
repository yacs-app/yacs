import { store } from "../store/index";
import { Types, CallStatus, type ICallState } from "./types";
import type { Peer, MediaConnection } from "peerjs";
import { peerConfig } from "../config";
import Axios from "axios";
import * as timer from "../helpers/timer";
import * as ringtone from "../helpers/ringtone";
import { CallEvent } from "@yacs/dto/events";
import { type IMessage } from "../message/message-types";
import { MessageStatus } from "../message/message-types";
import { getSocket } from "../socket";
import { messageActions } from "src/message/redux/message-slice";
import { addOrUpdate } from "src/message/message-service";

async function loadPeer() {
  const { Peer } = await import("peerjs");
  return Peer;
}

async function incoming(message: IMessage) {
  const Peer = await loadPeer();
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
  peer.on("call", (call) => {
    askAnswer(message, call, peer);
  });
}
export function onCall(message: IMessage) {
  addOrUpdate({ ...message, key: message._id! });
  incoming(message).catch((err) => console.error("Unable to receive call", err));
}

function playStream(stream: MediaStream) {
  const audio = new Audio();
  audio.srcObject = stream;
  audio.play();
}

async function getAudioStream() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return null;
  }
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  } catch (err) {
    return null;
  }
}

function stopAudioTrack(stream: MediaStream) {
  const tracks = stream.getAudioTracks();
  if (tracks[0]) {
    tracks[0].stop();
  }
}

function setCallState(payload: Partial<ICallState>) {
  store.dispatch({
    type: Types.SET,
    payload,
  });
}

let localStream: MediaStream | null;
export async function make(conversationId: string) {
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
    store.dispatch(messageActions.add({ ...message, isAuthor: true, key: message._id }));
    const Peer = await loadPeer();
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
      if (stream.active) {
        playStream(stream);
      }
    });

    store.dispatch({
      type: Types.SET,
      payload: { call, peer },
    });

    call.on("close", () => {
      store.dispatch({
        type: Types.SET,
        payload: { active: false },
      });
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
}

function askAnswer(message: IMessage, call: MediaConnection, peer: Peer) {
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
    if (stream.active) {
      playStream(stream);
    }
  });
}

export async function answer() {
  ringtone.stop();
  const callState = store.getState().call;
  localStream = await getAudioStream();
  const call = callState!.call!;
  call.answer(localStream || undefined);
  store.dispatch({
    type: Types.STATUS,
    payload: CallStatus.CONNECTED,
  });
  startClock();
  updateConnectedHistory();
  getSocket().emit(CallEvent.ANSWER, { messageId: callState.messageId });
}

export function handleAnswer() {
  ringtone.stopDialTone();
  store.dispatch({
    type: Types.STATUS,
    payload: CallStatus.CONNECTED,
  });
  updateConnectedHistory();
  startClock();
}

export async function disconnect() {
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
  getSocket().emit(CallEvent.DISCONNECT, { messageId: callState.messageId, duration: totalDuration });
}

export function decline() {}

export function cancel() {
  disconnect();
}

let clockTimeout: NodeJS.Timeout | null = null;
let duration = 0;

function startClock() {
  // Clear existing timeout to prevent multiple clocks
  if (clockTimeout) {
    clearInterval(clockTimeout);
  }

  clockTimeout = setInterval(() => {
    store.dispatch({
      type: Types.SET,
      payload: { duration },
    });
    duration += 1;
  }, 1000);
}

function stopClock() {
  if (clockTimeout) {
    clearInterval(clockTimeout);
    clockTimeout = null;
  }
  const totalDuration = duration;
  duration = 0;
  store.dispatch({
    type: Types.SET,
    payload: { duration },
  });
  return totalDuration;
}

function updateDurationHistory(d: number) {
  const callState = store.getState().call;
  store.dispatch(
    messageActions.update({
      _id: callState.messageId!,
      conversationId: callState.conversationId!,
      size: d,
    }),
  );
}

function updateConnectedHistory() {
  const callState = store.getState().call;
  store.dispatch(
    messageActions.update({
      _id: callState.messageId!,
      conversationId: callState.conversationId!,
      status: MessageStatus.ACCEPTED,
    } as any),
  );
}
