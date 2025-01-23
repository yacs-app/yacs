import { MessageEvent } from "@yacs/dto/events";
import { useSocket, useSocketEvent } from "../socket-listener";
import type { IMessage } from "./message.interface";
import { useDispatch } from "src/store/hooks";
import { useRef } from "react";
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

export function useOnMessage(callback: (message: IMessage) => void) {
  useSocketEvent(MessageEvent.CREATE, callback);
}
