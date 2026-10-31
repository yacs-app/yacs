const toMatch = [/Android/i, /webOS/i, /iPhone/i, /iPad/i, /iPod/i, /BlackBerry/i, /Windows Phone/i];

const _isMobile = toMatch.some((toMatchItem) => navigator.userAgent.match(toMatchItem));
export const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

export function isMobile() {
  return _isMobile;
}
export function isVisible() {
  return document.visibilityState === "visible";
}

export function onFocus(callback: () => void) {
  window.addEventListener("focus", callback);
}
