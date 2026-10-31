import { store } from "../store/index";
import { Types, CallStatus, type ICallState } from "./types";
import type { Peer, MediaConnection } from "peerjs";
import { getPeerOptions } from "src/peer/peer-options";
import Axios from "axios";
import * as ringtone from "../helpers/ringtone";
import { CallEvent } from "@yacs/dto/events";
import { type IMessage, MessageStatus } from "../message/message-types";
import { getSocket } from "../socket";
import { messageActions } from "src/message/redux/message-slice";
import { addOrUpdate } from "src/message/message-service";
import { errorMessage } from "src/helpers/request";

const RING_TIMEOUT = 45000;
const CONNECT_TIMEOUT = 20000;

export interface IncomingCall extends IMessage {
  callerPeerId: string;
}

interface CallEventPayload {
  messageId: string;
  conversationId: string;
}

let localStream: MediaStream | null = null;
let remoteAudio: HTMLAudioElement | null = null;
let ringTimer: ReturnType<typeof setTimeout> | undefined;
let connectTimer: ReturnType<typeof setTimeout> | undefined;
let clockTimer: ReturnType<typeof setInterval> | undefined;
let duration = 0;

function setCallState(payload: Partial<ICallState>) {
  store.dispatch({ type: Types.SET, payload });
}

function isCurrentCall(call: MediaConnection) {
  return store.getState().call.call === call;
}

async function createPeer() {
  const [{ Peer }, options] = await Promise.all([import("peerjs"), getPeerOptions()]);
  const peer = new Peer(options);
  try {
    await new Promise<void>((resolve, reject) => {
      peer.once("open", () => resolve());
      peer.once("error", reject);
    });
  } catch (err) {
    peer.destroy();
    throw err;
  }
  peer.on("error", (err) => {
    if (store.getState().call.peer === peer) {
      fail(err);
    }
  });
  peer.on("disconnected", () => {
    if (!peer.destroyed && store.getState().call.peer === peer) {
      peer.reconnect();
    }
  });
  return peer;
}

async function getAudioStream() {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Calls are not supported in this browser");
  }
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  } catch {
    throw new Error("Microphone permission is required for calls");
  }
}

function playStream(stream: MediaStream) {
  remoteAudio ??= new Audio();
  remoteAudio.srcObject = stream;
  remoteAudio.play().catch((err) => setCallState({ error: errorMessage(err) }));
}

function markConnected() {
  if (store.getState().call.status === CallStatus.CONNECTED) {
    return;
  }
  clearTimeout(connectTimer);
  clearTimeout(ringTimer);
  ringtone.stop();
  ringtone.stopDialTone();
  setCallState({ status: CallStatus.CONNECTED });
  startClock();
  updateConnectedHistory();
}

function startJoining() {
  const { status, messageId } = store.getState().call;
  if (status === CallStatus.CONNECTED) {
    return;
  }
  clearTimeout(ringTimer);
  ringtone.stop();
  ringtone.stopDialTone();
  setCallState({ status: CallStatus.JOINING });
  clearTimeout(connectTimer);
  connectTimer = setTimeout(() => {
    fail(new Error("Couldn't connect the call. Check your connection and try again."));
    notifyDisconnect(messageId, 0);
  }, CONNECT_TIMEOUT);
}

function attach(call: MediaConnection) {
  setCallState({ call });
  call.on("stream", (stream) => {
    if (isCurrentCall(call)) {
      playStream(stream);
      markConnected();
    }
  });
  call.on("close", () => {
    if (isCurrentCall(call)) {
      disconnect();
    }
  });
  call.on("error", (err) => {
    if (isCurrentCall(call)) {
      fail(err);
    }
  });
}

function release(call?: MediaConnection, peer?: Peer) {
  clearTimeout(ringTimer);
  clearTimeout(connectTimer);
  ringtone.stop();
  ringtone.stopDialTone();
  call?.close();
  peer?.destroy();
  stopLocalStream();
  if (remoteAudio) {
    remoteAudio.pause();
    remoteAudio.srcObject = null;
    remoteAudio = null;
  }
}

function fail(err: unknown) {
  const { call, peer } = store.getState().call;
  setCallState({ call: undefined, peer: undefined, error: errorMessage(err) });
  release(call, peer);
  stopClock();
}

function endCall() {
  const { call, peer } = store.getState().call;
  setCallState({ active: false, error: undefined, remotePeerId: undefined, call: undefined, peer: undefined });
  release(call, peer);
  const total = stopClock();
  if (total > 0) {
    updateDurationHistory(total);
  }
  return total;
}

function stopLocalStream() {
  localStream?.getTracks().forEach((track) => track.stop());
  localStream = null;
}

function isStillCalling(messageId?: string) {
  const state = store.getState().call;
  return state.active && state.messageId === messageId;
}

function notifyDisconnect(messageId: string | undefined, total: number) {
  if (messageId) {
    getSocket().emit(CallEvent.DISCONNECT, { messageId, duration: total });
  }
}

export async function make(conversationId: string) {
  if (store.getState().call.active) {
    return;
  }
  ringtone.playDialTone();
  setCallState({
    active: true,
    conversationId,
    messageId: undefined,
    type: "outgoing",
    status: CallStatus.CONNECTING,
    error: undefined,
    duration: 0,
  });
  try {
    localStream = await getAudioStream();
    if (!store.getState().call.active) {
      stopLocalStream();
      return;
    }
    const peer = await createPeer();
    if (!store.getState().call.active) {
      peer.destroy();
      stopLocalStream();
      return;
    }
    setCallState({ peer });
    peer.on("call", (call) => {
      const state = store.getState().call;
      if (!state.active || state.call || !localStream) {
        call.close();
        return;
      }
      call.answer(localStream);
      attach(call);
    });
    const { data: message } = await Axios.post<IMessage>(`/api/conversations/${conversationId}/call`, { peerId: peer.id });
    if (!store.getState().call.active) {
      notifyDisconnect(message._id, 0);
      return;
    }
    setCallState({ messageId: message._id });
    store.dispatch(messageActions.add({ ...message, isAuthor: true }));
    ringTimer = setTimeout(disconnect, RING_TIMEOUT);
  } catch (err) {
    fail(err);
  }
}

export function onCall({ callerPeerId, ...message }: IncomingCall) {
  addOrUpdate(message);
  if (store.getState().call.active) {
    notifyDisconnect(message._id, 0);
    return;
  }
  ringtone.play();
  setCallState({
    active: true,
    conversationId: message.conversationId,
    messageId: message._id,
    remotePeerId: callerPeerId,
    type: "incoming",
    status: CallStatus.CONNECTING,
    error: undefined,
    duration: 0,
  });
  ringTimer = setTimeout(endCall, RING_TIMEOUT);
}

export async function answer() {
  const state = store.getState().call;
  if (!state.active || state.type !== "incoming" || !state.remotePeerId || state.status !== CallStatus.CONNECTING) {
    return;
  }
  setCallState({ status: CallStatus.JOINING });
  clearTimeout(ringTimer);
  ringtone.stop();
  try {
    localStream = await getAudioStream();
    if (!isStillCalling(state.messageId)) {
      stopLocalStream();
      return;
    }
    const peer = await createPeer();
    if (!isStillCalling(state.messageId)) {
      peer.destroy();
      stopLocalStream();
      return;
    }
    setCallState({ peer });
    attach(peer.call(state.remotePeerId, localStream));
    startJoining();
    getSocket().emit(CallEvent.ANSWER, { messageId: state.messageId });
  } catch (err) {
    fail(err);
    notifyDisconnect(state.messageId, 0);
  }
}

export function handleAnswer({ messageId }: CallEventPayload) {
  const state = store.getState().call;
  if (!state.active || state.messageId !== messageId) {
    return;
  }
  if (state.type === "incoming") {
    endCall();
    return;
  }
  startJoining();
}

export function disconnect() {
  const { active, messageId } = store.getState().call;
  if (!active) {
    return;
  }
  notifyDisconnect(messageId, endCall());
}

export function onRemoteDisconnect({ messageId }: CallEventPayload) {
  const state = store.getState().call;
  if (!state.active || state.messageId !== messageId) {
    return;
  }
  endCall();
}

export function cancel() {
  disconnect();
}

window.addEventListener("pagehide", disconnect);

function startClock() {
  clearInterval(clockTimer);
  duration = 0;
  clockTimer = setInterval(() => {
    duration += 1;
    setCallState({ duration });
  }, 1000);
}

function stopClock() {
  clearInterval(clockTimer);
  clockTimer = undefined;
  const total = duration;
  duration = 0;
  setCallState({ duration });
  return total;
}

function updateDurationHistory(total: number) {
  const { messageId, conversationId } = store.getState().call;
  if (messageId && conversationId) {
    store.dispatch(messageActions.update({ _id: messageId, conversationId, size: total }));
  }
}

function updateConnectedHistory() {
  const { messageId, conversationId } = store.getState().call;
  if (messageId && conversationId) {
    store.dispatch(messageActions.update({ _id: messageId, conversationId, status: MessageStatus.ACCEPTED }));
  }
}
