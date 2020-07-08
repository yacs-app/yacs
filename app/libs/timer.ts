export const sleep = <T>(time: number, arg?: T) => new Promise<T>((resolve) => {
    setTimeout(() => resolve(arg), time);
});
