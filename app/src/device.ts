const toMatch = [/Android/i, /webOS/i, /iPhone/i, /iPad/i, /iPod/i, /BlackBerry/i, /Windows Phone/i];

const _isMobile = toMatch.some((toMatchItem) => navigator.userAgent.match(toMatchItem));
export const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

export const isMobile = () => _isMobile;
export const isVisible = () => document.visibilityState === "visible";

export function onFocus(callback: () => void) {
  window.addEventListener("focus", callback);
}
