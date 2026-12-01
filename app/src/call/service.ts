import { store } from "../store/index";
import { Types, CallStatus, type ICallState } from "./types";
import type { MediaConnection } from "peerjs";
import { callPeer, getOpenPeer, onPeerUnavailable, setMediaCallHandler } from "src/peer/service";
import * as ringtone from "../helpers/ringtone";
import type { ICallRef } from "@yacs/dto/call";
import { CallEvent } from "@yacs/dto/events";
import { decodeResult, encodeRequest, isRequestError, type RequestPayload } from "@yacs/dto/requests";
import type { IMessage } from "../message/types";
import { getSocket } from "../socket";
import { messageActions } from "src/message/redux/message-slice";
import { addOrUpdate } from "src/message/service";
import { MessageSchema } from "@yacs/dto/proto/message";
import { errorMessage, request } from "src/helpers/request";
import { setCallMuted, startCallSession } from "./device-session";
import { messageSchemaToMessage } from "src/conversation/schema-converter";

const RING_TIMEOUT = 45000;
const CONNECT_TIMEOUT = 20000;
const ANSWER_TIMEOUT = 10000;

export interface IncomingCall extends IMessage {
  callerPeerId: string;
}

let localStream: MediaStream | null = null;
let stopWatchingPeer: (() => void) | undefined;
let activeCall: MediaConnection | undefined;
// Stops the OS media controls and wake lock of the connected call (see device-session.ts).
let endCallSession: (() => void) | undefined;
let remoteAudio: HTMLAudioElement | null = null;
let ringTimer: ReturnType<typeof setTimeout> | undefined;
let connectTimer: ReturnType<typeof setTimeout> | undefined;
let clockTimer: ReturnType<typeof setInterval> | undefined;
let duration = 0;
let pendingAnswer: string | undefined;

function setCallState(payload: Partial<ICallState>) {
  store.dispatch({ type: Types.SET, payload });
}

function isCurrentCall(call: MediaConnection) {
  return activeCall === call;
}

interface CallMetadata {
  messageId?: string;
}

function onMediaCall(call: MediaConnection) {
  const state = store.getState().call;
  const { messageId } = (call.metadata ?? {}) as CallMetadata;
  const expected = !state.messageId || state.messageId === messageId;
  if (!state.active || state.type !== "outgoing" || activeCall || !localStream || !expected) {
    call.close();
    return;
  }
  call.answer(localStream);
  attach(call);
}

setMediaCallHandler(onMediaCall);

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

function playRemoteAudio(audio: HTMLAudioElement) {
  audio.play().catch((err: unknown) => {
    if (!(err instanceof DOMException) || err.name !== "NotAllowedError") {
      setCallState({ error: errorMessage(err) });
      return;
    }
    setCallState({ error: "Tap anywhere to turn on call audio" });
    document.addEventListener(
      "pointerdown",
      () => {
        if (audio === remoteAudio) {
          setCallState({ error: undefined });
          playRemoteAudio(audio);
        }
      },
      { once: true },
    );
  });
}

function playStream(stream: MediaStream) {
  remoteAudio ??= new Audio();
  remoteAudio.srcObject = stream;
  playRemoteAudio(remoteAudio);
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
  stopWatchingPeer?.();
  stopWatchingPeer = undefined;
  clearTimeout(connectTimer);
  clearTimeout(ringTimer);
  ringtone.stop();
  ringtone.stopDialTone();
  setCallState({ status: CallStatus.CONNECTED });
  startClock();
  const { conversationId, muted } = store.getState().call;
  const peer = store.getState().conversation.data.find((c) => c._id === conversationId)?.user;
  endCallSession?.();
  endCallSession = startCallSession({ title: peer?.name ?? "Call", muted, onHangUp: disconnect, onToggleMute: toggleMute });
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
  activeCall = undefined;
  stopWatchingPeer?.();
  stopWatchingPeer = undefined;
  clearTimeout(ringTimer);
  clearTimeout(connectTimer);
  ringtone.stop();
  ringtone.stopDialTone();
  call?.close();
  stopLocalStream();
  endCallSession?.();
  endCallSession = undefined;
  if (remoteAudio) {
    remoteAudio.pause();
    remoteAudio.srcObject = null;
    remoteAudio = null;
  }
}

function fail(err: unknown) {
  setCallState({ error: errorMessage(err) });
  release();
  stopClock();
}

function endCall() {
  setCallState({
    active: false,
    muted: false,
    error: undefined,
    remotePeerId: undefined,
  });
  release();
  return stopClock();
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
    const peer = await getOpenPeer();
    if (!store.getState().call.active) {
      stopLocalStream();
      return;
    }
    const [created] = await request(MessageSchema, {
      url: `/api/conversations/${conversationId}/call`,
      method: "POST",
      data: { peerId: peer.id },
    });
    const message = messageSchemaToMessage(created);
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
  if (pendingAnswer === message._id) {
    pendingAnswer = undefined;
    void answer();
  }
}

export function openCall(messageId: string, autoAnswer: boolean) {
  const state = store.getState().call;
  if (state.active && state.messageId === messageId) {
    if (autoAnswer) {
      void answer();
    }
    return;
  }
  pendingAnswer = autoAnswer ? messageId : undefined;
}

export function consumeLaunchParams() {
  const url = new URL(location.href);
  const messageId = url.searchParams.get("call");
  if (!messageId) {
    return;
  }
  openCall(messageId, url.searchParams.has("answer"));
  url.searchParams.delete("call");
  url.searchParams.delete("answer");
  history.replaceState(history.state, "", url);
}

async function claimAnswer(messageId: string) {
  const payload: RequestPayload<CallEvent.ANSWER> = { messageId };
  const response: unknown = await getSocket()
    .timeout(ANSWER_TIMEOUT)
    .emitWithAck(CallEvent.ANSWER, encodeRequest(CallEvent.ANSWER, payload));
  const result = isRequestError(response)
    ? { ok: false, error: String(response._error) }
    : decodeResult(CallEvent.ANSWER, response);
  if (!result.ok) {
    throw new Error(result.error ?? "This call is no longer available");
  }
}

export async function answer() {
  const state = store.getState().call;
  if (!state.active || state.type !== "incoming" || !state.remotePeerId || state.status !== CallStatus.CONNECTING) {
    return;
  }
  setCallState({ status: CallStatus.JOINING });
  clearTimeout(ringTimer);
  ringtone.stop();
  let claimed = false;
  try {
    localStream = await getAudioStream();
    if (!isStillCalling(state.messageId)) {
      stopLocalStream();
      return;
    }
    await claimAnswer(state.messageId!);
    claimed = true;
    const call = await callPeer(state.remotePeerId, localStream, { messageId: state.messageId });
    if (!isStillCalling(state.messageId)) {
      call.close();
      stopLocalStream();
      return;
    }
    stopWatchingPeer = onPeerUnavailable(state.remotePeerId, () => {
      fail(new Error("The caller is no longer reachable"));
      notifyDisconnect(state.messageId, 0);
    });
    attach(call);
    startJoining();
  } catch (err) {
    fail(err);
    if (claimed) {
      notifyDisconnect(state.messageId, 0);
    }
  }
}

export function handleAnswer({ messageId }: ICallRef) {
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

export function onRemoteDisconnect({ messageId }: ICallRef) {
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
  setCallMuted(store.getState().call.muted);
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
