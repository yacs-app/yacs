import { useEffect, useEffectEvent, type RefObject } from "react";

type EventMapOf<T> = T extends Window
  ? WindowEventMap
  : T extends Document
    ? DocumentEventMap
    : T extends HTMLElement
      ? HTMLElementEventMap
      : T extends VisualViewport
        ? VisualViewportEventMap
        : T extends MediaQueryList
          ? MediaQueryListEventMap
          : Record<string, Event>;

type ListenerTarget<T> = T | RefObject<T | null> | null | undefined;

function isRef<T extends EventTarget>(target: ListenerTarget<T>): target is RefObject<T | null> {
  return target != null && "current" in target;
}

export function useListener<T extends EventTarget, K extends keyof EventMapOf<T> & string>(
  target: ListenerTarget<T>,
  type: K,
  listener: (event: EventMapOf<T>[K]) => void,
  options?: AddEventListenerOptions,
) {
  const onEvent = useEffectEvent((event: Event) => listener(event as EventMapOf<T>[K]));
  const capture = options?.capture;
  const passive = options?.passive;
  const once = options?.once;

  useEffect(() => {
    const element = isRef(target) ? target.current : target;
    if (!element) return;
    const handler = (event: Event) => onEvent(event);
    const listenerOptions = { capture, passive, once };
    element.addEventListener(type, handler, listenerOptions);
    return () => element.removeEventListener(type, handler, listenerOptions);
  }, [target, type, capture, passive, once]);
}
