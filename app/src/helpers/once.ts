type AsyncFn<T> = () => Promise<T>;

export function once<T>(fn: AsyncFn<T>): AsyncFn<T> {
  let pending: Promise<T> | undefined;
  return () => {
    pending ??= fn().finally(() => {
      pending = undefined;
    });
    return pending;
  };
}

export namespace once {
  export function cached<T>(fn: AsyncFn<T>): AsyncFn<T> {
    let result: Promise<T> | undefined;
    return () => {
      result ??= fn().catch((err: unknown) => {
        result = undefined;
        throw err;
      });
      return result;
    };
  }
}
