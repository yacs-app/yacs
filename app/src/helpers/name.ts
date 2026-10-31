export function toThumb(user: any) {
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
  "0EA5E9",
  "6366F1",
  "8B5CF6",
  "D946EF",
  "EC4899",
  "F43F5E",
  "F97316",
  "F59E0B",
  "84CC16",
  "22C55E",
  "10B981",
  "14B8A6",
  "06B6D4",
  "3B82F6",
  "A855F7",
  "64748B",
];
const colorsId = new Map<string, string>();
export function getUserColor(id?: string) {
  if (!id) {
    return `#${colors[0]}`;
  }
  if (colorsId.has(id)) {
    return colorsId.get(id)!;
  }
  const c = `#${colors[parseInt(id[id.length - 1], 16)]}`;
  colorsId.set(id, c);
  return c;
}
