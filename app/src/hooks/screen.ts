import { useEffect, useState } from "react";

const breakpoints = {
    mobile: 768,
    tablet: 1280,
};
export function useScreen(type: keyof typeof breakpoints) {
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
