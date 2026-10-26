import { MessageEvent } from "@yacs/dto/events";
import { useSocket } from "../socket-listener";
import type { IMessage } from "./message-types";
import { useDispatch } from "src/store/hooks";
import { useEffect, useRef } from "react";
import scrollTo from "animated-scroll-to";
import { messageActions } from "./redux/message-slice";

export function useScrollToBottom() {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<any>(null);
  function scroll() {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      if (!ref.current) return;
      scrollTo(ref.current.scrollHeight, {
        elementToScroll: ref.current,
        cancelOnUserAction: true,
      });
    }, 100);
  }
  return [ref, scroll] as const;
}

export function useMessage(conversationId: string) {
  const socket = useSocket();
  const dispatch = useDispatch();
  function send(message: IMessage) {
    return socket.send<IMessage>(MessageEvent.CREATE, message);
  }
  async function removeAll(id: string[]) {
    await socket.send(MessageEvent.DELETE_ALL, id);
    dispatch(messageActions.remove({ conversationId, messages: new Set(id) }));
  }
  return { send, removeAll };
}

export function useFreshMessages(conversationId: string, isLoaded: boolean, messages: IMessage[]) {
  const known = useRef<Set<string> | null>(null);
  const loadedFor = useRef(conversationId);
  if (loadedFor.current !== conversationId) {
    loadedFor.current = conversationId;
    known.current = null;
  }
  const fresh: IMessage[] = [];
  if (known.current) {
    for (const message of messages) {
      if (known.current.has(message.key)) {
        break;
      }
      fresh.push(message);
    }
  }
  useEffect(() => {
    if (isLoaded || known.current) {
      known.current = new Set(messages.map((m) => m.key));
    }
  });
  return fresh;
}
