import React, { HTMLProps, forwardRef, useImperativeHandle, useRef } from "react";

interface ILoaderProps extends HTMLProps<HTMLDivElement> {
    onNext(): Promise<void> | void;
    threshold?: number;
}
export const InfiniteLoader = forwardRef<HTMLDivElement, ILoaderProps>(function InfiniteLoader(
    { onNext, threshold = 100, children, ...props },
    ref,
) {
    useImperativeHandle(ref, () => element.current);

    const element = useRef<HTMLDivElement>(null);
    const state = useRef({ active: true, loading: false });
    const handleScroll = async () => {
        const { scrollHeight: height, scrollTop, offsetHeight } = element.current;
        const offset = height - (offsetHeight - scrollTop);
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
    };
    return (
        <div ref={element} {...props} onScroll={handleScroll}>
            {children}
        </div>
    );
});
