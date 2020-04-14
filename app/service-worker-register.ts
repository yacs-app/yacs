// * Only register a service worker if it's supported */
export default () => {
	if ('serviceWorker' in navigator) {
	  navigator.serviceWorker.register('/service-worker.js');
	}
}