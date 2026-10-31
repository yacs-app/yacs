import { useCallback, useState, useLayoutEffect } from "react";
import { useListener } from "./listener";

const useBrowserLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : () => {};

type Width = number;
type Height = number;
type Size = readonly [Width, Height];

export function getViewportSize(): Size {
  if (window.visualViewport) {
    return [window.visualViewport.width, window.visualViewport.height] as const;
  }

  return [window.innerWidth, window.innerHeight] as const;
}

export function syncViewportToCss() {
  const viewport = window.visualViewport;
  if (!viewport || !window.matchMedia("(pointer: coarse)").matches) return;
  const root = document.documentElement;
  root.dataset.keyboardViewport = "";
  let frame = 0;
  const update = () => {
    frame = 0;
    root.style.setProperty("--viewport-height", `${viewport.height}px`);
    root.style.setProperty("--viewport-top", `${viewport.offsetTop}px`);
  };
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  update();
  viewport.addEventListener("resize", schedule);
  viewport.addEventListener("scroll", schedule);
}

export function useViewportSize() {
  const [viewportSize, setViewportSize] = useState<Size>(getViewportSize);
  const updateViewportSize = useCallback(() => {
    const viewportSize = getViewportSize();

    setViewportSize((oldViewportSize) => {
      if (oldViewportSize && oldViewportSize[0] === viewportSize[0] && oldViewportSize[1] === viewportSize[1]) {
        return oldViewportSize;
      }

      return viewportSize;
    });
  }, []);
  useBrowserLayoutEffect(updateViewportSize, [updateViewportSize]);

  function effectTwice() {
    updateViewportSize();
    setTimeout(updateViewportSize, 1000);
  }

  useListener(window, "resize", effectTwice);
  useListener(window, "orientationchange", effectTwice);
  useListener(window.visualViewport, "resize", effectTwice);

  return viewportSize;
}
