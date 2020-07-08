export const truncate = (text: string, length: number) => ((text.length > length) ? `${text.substr(0, length - 1)}...` : text);
