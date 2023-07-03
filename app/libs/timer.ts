export const sleep = <T>(time: number, arg?: T) =>
    new Promise<T | undefined>((resolve) => {
        setTimeout(() => resolve(arg), time);
    });
