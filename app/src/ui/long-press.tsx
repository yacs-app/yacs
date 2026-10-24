import {
  cloneElement,
  useEffect,
  useRef,
  type HTMLAttributes,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type TouchEvent,
} from "react";

type PressableProps = HTMLAttributes<HTMLElement>;

export interface LongPressProps {
  children: ReactElement<PressableProps>;
  onLongPress: (target: HTMLElement) => void;
  delay?: number;
  moveThreshold?: number;
  disabled?: boolean;
}

export function LongPress({ children, onLongPress, delay = 500, moveThreshold = 10, disabled }: LongPressProps) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const origin = useRef({ x: 0, y: 0 });
  const fired = useRef(false);

  function cancel() {
        clearTimeout(timer.current);
        timer.current = undefined;
      }

  useEffect(() => cancel, []);

  const child = children.props;

  return cloneElement(children, {
    style: { WebkitTouchCallout: "none", ...child.style },
    onPointerDown(e: PointerEvent<HTMLElement>) {
      child.onPointerDown?.(e);
      fired.current = false;
      if (disabled || (e.pointerType === "mouse" && e.button !== 0)) {
        return;
      }
      const target = e.currentTarget;
      origin.current = { x: e.clientX, y: e.clientY };
      cancel();
      timer.current = setTimeout(() => {
        timer.current = undefined;
        fired.current = true;
        onLongPress(target);
      }, delay);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      child.onPointerMove?.(e);
      if (timer.current && Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > moveThreshold) {
        cancel();
      }
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      child.onPointerUp?.(e);
      cancel();
    },
    onPointerCancel(e: PointerEvent<HTMLElement>) {
      child.onPointerCancel?.(e);
      cancel();
    },
    onPointerLeave(e: PointerEvent<HTMLElement>) {
      child.onPointerLeave?.(e);
      cancel();
    },
    onTouchEnd(e: TouchEvent<HTMLElement>) {
      child.onTouchEnd?.(e);
      if (fired.current) {
        e.preventDefault();
      }
    },
    onContextMenu(e: MouseEvent<HTMLElement>) {
      child.onContextMenu?.(e);
      if (disabled) {
        return;
      }
      e.preventDefault();
      if (fired.current) {
        return;
      }
      if (timer.current) {
        cancel();
        fired.current = true;
      }
      onLongPress(e.currentTarget);
    },
    onClickCapture(e: MouseEvent<HTMLElement>) {
      child.onClickCapture?.(e);
      if (fired.current) {
        fired.current = false;
        e.preventDefault();
        e.stopPropagation();
      }
    },
  });
}
