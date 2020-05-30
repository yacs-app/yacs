export const toThumb = (user: any) => {
	if (!user) {
		return "U";
	}
	if (!user.name) {
		return "U";
    }
    const chunks = user.name.split(" ");
    if (chunks.length === 1) {
        return chunks[0][0].toUpperCase();
    }
	return (chunks[0][0] || "") + (chunks[chunks.length - 1][0] || "");
}

export const colors = [
	"607D8B",
    "6D4C41",
    "2E7D32",
    "AD1457",
    "283593",
    "827717",
    "6A1B9A",
    "BF360C",
    "347474",
    "35495e",
    "ee8572",
    "192965",
    "3282b8",
    "9d2503",
    "2c786c",
    "4a69bb"
]

export const getUserColor = (id?: string) => {
    if (!id) {
        return `#${colors[0]}`;
    }
    return '#' + colors[parseInt(id[id.length - 1], 16)];
}
