export const sleep = <T>(time: number, arg?: T) => {
    return new Promise<T>((resolve) => {
        setTimeout(() => resolve(arg), time);
    });
}
