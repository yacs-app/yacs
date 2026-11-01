import { store } from "../store/index";
import { Types, CallStatus, type AudioRoute, type ICallState } from "./types";
import { isMobile } from "src/device";
import type { Peer, MediaConnection } from "peerjs";
import { getPeerOptions } from "src/peer/options";
import axios from "axios";
import * as ringtone from "../helpers/ringtone";
import { CallEvent } from "@yacs/dto/events";
import { type IMessage, MessageStatus } from "../message/types";
import { getSocket } from "../socket";
import { messageActions } from "src/message/redux/message-slice";
import { addOrUpdate } from "src/message/service";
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

type AudioOutputs = Record<AudioRoute, string>;

let localStream: MediaStream | null = null;
let activePeer: Peer | undefined;
let activeCall: MediaConnection | undefined;
let remoteAudio: HTMLAudioElement | null = null;
let audioOutputs: AudioOutputs | undefined;
let ringTimer: ReturnType<typeof setTimeout> | undefined;
let connectTimer: ReturnType<typeof setTimeout> | undefined;
let clockTimer: ReturnType<typeof setInterval> | undefined;
let duration = 0;

function setCallState(payload: Partial<ICallState>) {
  store.dispatch({ type: Types.SET, payload });
}

function isCurrentCall(call: MediaConnection) {
  return activeCall === call;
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
    if (activePeer === peer) {
      fail(err);
    }
  });
  peer.on("disconnected", () => {
    if (!peer.destroyed && activePeer === peer) {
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

async function findAudioOutputs(): Promise<AudioOutputs | undefined> {
  if (!isMobile() || !("setSinkId" in HTMLMediaElement.prototype)) {
    return undefined;
  }
  const devices = await navigator.mediaDevices.enumerateDevices();
  const outputs = devices.filter((device) => device.kind === "audiooutput");
  const speaker = outputs.find((device) => /speaker/i.test(device.label));
  const earpiece = outputs.find((device) => /earpiece|receiver|handset/i.test(device.label));
  if (!speaker || !earpiece) {
    return undefined;
  }
  return { speaker: speaker.deviceId, earpiece: earpiece.deviceId };
}

async function initAudioRoute(audio: HTMLAudioElement) {
  const outputs = await findAudioOutputs();
  if (!outputs || audio !== remoteAudio) {
    return;
  }
  audioOutputs = outputs;
  await audio.setSinkId(outputs.earpiece);
  setCallState({ audioRoute: "earpiece" });
}

function playStream(stream: MediaStream) {
  remoteAudio ??= new Audio();
  remoteAudio.srcObject = stream;
  remoteAudio.play().catch((err) => setCallState({ error: errorMessage(err) }));
  if (!audioOutputs) {
    initAudioRoute(remoteAudio).catch((err) => setCallState({ error: errorMessage(err) }));
  }
}

function applyMute() {
  const { muted } = store.getState().call;
  localStream?.getAudioTracks().forEach((track) => {
    track.enabled = !muted;
  });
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
  activeCall = call;
  applyMute();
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

function release() {
  const call = activeCall;
  const peer = activePeer;
  activeCall = undefined;
  activePeer = undefined;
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
  audioOutputs = undefined;
}

function fail(err: unknown) {
  setCallState({ audioRoute: undefined, error: errorMessage(err) });
  release();
  stopClock();
}

function endCall() {
  setCallState({
    active: false,
    muted: false,
    audioRoute: undefined,
    error: undefined,
    remotePeerId: undefined,
  });
  release();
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
    activePeer = peer;
    peer.on("call", (call) => {
      const state = store.getState().call;
      if (!state.active || activeCall || !localStream) {
        call.close();
        return;
      }
      call.answer(localStream);
      attach(call);
    });
    const { data: message } = await axios.post<IMessage>(`/api/conversations/${conversationId}/call`, { peerId: peer.id });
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
    activePeer = peer;
    attach(peer.call(state.remotePeerId, localStream));
    startJoining();
    updateConnectedHistory();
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
  updateConnectedHistory();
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

export function toggleMute() {
  setCallState({ muted: !store.getState().call.muted });
  applyMute();
}

export async function setAudioRoute(route: AudioRoute) {
  if (!remoteAudio || !audioOutputs) {
    return;
  }
  try {
    await remoteAudio.setSinkId(audioOutputs[route]);
    setCallState({ audioRoute: route });
  } catch (err) {
    setCallState({ error: errorMessage(err) });
  }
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
