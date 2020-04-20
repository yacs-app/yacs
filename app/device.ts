const toMatch = [
	/Android/i,
	/webOS/i,
	/iPhone/i,
	/iPad/i,
	/iPod/i,
	/BlackBerry/i,
	/Windows Phone/i
];

const _isMobile = toMatch.some((toMatchItem) => {
	return navigator.userAgent.match(toMatchItem);
});

export const isMobile = () => {
	return _isMobile;
}
export const isVisible = () => {
	return document.visibilityState === "visible"
}