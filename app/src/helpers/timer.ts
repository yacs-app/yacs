export function sleep<T>(time: number, arg?: T) {
  return new Promise<T | undefined>((resolve) => {
    setTimeout(() => resolve(arg), time);
  });
}
