import type { IMessage } from "./types";
import { useEffect, useRef, useSyncExternalStore } from "react";
import scrollTo from "animated-scroll-to";
import type { IConversation } from "src/conversation/types";
import { getPeerId } from "src/peer/service";
import { listPeers } from "./delivery";
import { getTransport, setTransport, subscribeTransport, type Transport } from "./transport";

export function useActiveTransport({ _id, isGroup, user }: IConversation): Transport | undefined {
  const isOnline = Boolean(user?.isOnline);
  const transport = useSyncExternalStore(subscribeTransport, () => getTransport(_id));
  useEffect(() => {
    if (isGroup) {
      return;
    }
    if (!isOnline) {
      setTransport(_id, "server");
      return;
    }
    listPeers(_id)
      .then(({ peers }) => setTransport(_id, peers.length && getPeerId() ? "p2p" : "relay"))
      .catch((err) => console.warn("Unable to check transport", err));
  }, [_id, isGroup, isOnline]);
  return isGroup ? "server" : transport;
}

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
