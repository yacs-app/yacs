import { useEffect, useState } from "react";

const breakpoints = {
    mobile: 768,
    tablet: 1280,
};

export type Breakpoint = keyof typeof breakpoints;
export function useScreen(type: Breakpoint) {
    const [screen, setScreen] = useState(false);
    useEffect(() => {
        const mediaWatcher = window.matchMedia(`(max-width: ${breakpoints[type]}px)`);
        setScreen(mediaWatcher.matches);
        function updateScreen(e: MediaQueryListEvent) {
            setScreen(e.matches);
        }
        mediaWatcher.addEventListener("change", updateScreen);
        return function cleanup() {
            mediaWatcher.removeEventListener("change", updateScreen);
        };
    }, []);
    return screen;
}

export function useVisibility(callback: (is: boolean) => void) {
    useEffect(() => {
        const handleVisibility = () => {
            callback(document.visibilityState === "visible");
        };
        window.addEventListener("visibilitychange", handleVisibility);
        return () => window.removeEventListener("visibilitychange", handleVisibility);
    }, []);
}
