import type { IMessage } from "./message-types";
import { useEffect, useRef } from "react";
import scrollTo from "animated-scroll-to";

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
      if (known.current.has(message._id)) {
        break;
      }
      fresh.push(message);
    }
  }
  useEffect(() => {
    if (isLoaded || known.current) {
      known.current = new Set(messages.map((m) => m._id));
    }
  });
  return fresh;
}
