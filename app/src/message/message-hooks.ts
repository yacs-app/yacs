import { MessageEvent } from "@yacs/dto/events";
import { useSocket } from "../socket-listener";
import type { IMessage } from "./message-types";
import { useDispatch } from "src/store/hooks";
import { useCallback, useEffect, useRef, useState } from "react";
import scrollTo from "animated-scroll-to";
import { messageActions } from "./redux/message-slice";

export function useScrollToBottom() {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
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

export function useMessageSelection(messages: IMessage[]) {
  const [selected, setSelected] = useState(() => new Set<string>());
  const toggle = useCallback((id: string, isSelected: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      if (isSelected) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }, []);
  const clear = useCallback(() => setSelected(new Set()), []);
  const selectAll = useCallback(() => {
    setSelected(new Set(messages.filter((m) => m.type !== "info" && m._id).map((m) => m._id!)));
  }, [messages]);
  return { selected, toggle, clear, selectAll };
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
