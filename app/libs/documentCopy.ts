export default (element: HTMLElement) => {
    // Before we copy, we are going to select the text.
	var selection = window.getSelection();
	if (!selection) {
		return false;
	}
    var range = document.createRange();
    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);
	document.execCommand('copy');
	return true;
}