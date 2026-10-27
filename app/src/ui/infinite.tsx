import { type HTMLProps, forwardRef, useImperativeHandle, useRef } from "react";

interface ILoaderProps extends HTMLProps<HTMLDivElement> {
  onNext(): Promise<void> | void;
  onBottom?(): void;
  threshold?: number;
}

const BOTTOM_TOLERANCE = 4;
export const InfiniteLoader = forwardRef<HTMLDivElement, ILoaderProps>(function InfiniteLoader(
  { onNext, onBottom, threshold = 100, children, ...props },
  ref,
) {
  useImperativeHandle(ref, () => element.current!);

  const element = useRef<HTMLDivElement>(null);
  const state = useRef({ active: true, loading: false });
  async function handleScroll() {
    const { scrollHeight: height, scrollTop, offsetHeight } = element.current!;
    const offset = height - (offsetHeight - scrollTop);
    if (onBottom && Math.abs(scrollTop) < BOTTOM_TOLERANCE) {
      onBottom();
    }
    if (!state.current.loading && threshold < offset) {
      state.current.active = true;
    }
    if (!state.current.active) {
      return;
    }
    if (offset < threshold) {
      state.current.active = false;
      state.current.loading = true;
      await onNext();
      state.current.loading = false;
    }
  }
  return (
    <div ref={element} {...props} onScroll={handleScroll}>
      {children}
    </div>
  );
});
