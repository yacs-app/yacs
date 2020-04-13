export const toThumb = (user: any) => {
	if (!user) {
		return "U";
	}
	if (!user.name) {
		return "U";
	}
	return user.name.split(" ").map((a: string) => a[0]).join("");
}