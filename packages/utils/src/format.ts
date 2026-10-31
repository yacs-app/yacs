const FILE_SIZE_STEP = 1024;
const FILE_SIZE_UNITS = ["kB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];

export function humanFileSize(bytes: number): string {
  if (Math.abs(bytes) < FILE_SIZE_STEP) {
    return `${bytes} B`;
  }
  let size = bytes;
  let unit = -1;
  do {
    size /= FILE_SIZE_STEP;
    unit++;
  } while (Math.abs(size) >= FILE_SIZE_STEP && unit < FILE_SIZE_UNITS.length - 1);
  return `${size.toFixed(1)} ${FILE_SIZE_UNITS[unit]}`;
}
