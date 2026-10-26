const pad = (value: number) => String(value).padStart(2, "0");

export function timeConverter(totalSec?: number): string {
  const total = Math.max(0, Math.floor(totalSec ?? 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours === 0) {
    return `${minutes}:${pad(seconds)}`;
  }
  return `${hours}:${pad(minutes)}:${pad(seconds)}`;
}
