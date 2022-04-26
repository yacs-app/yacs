import { useState } from "react";

export function useAsyncPost<T extends (...args: any[]) => any, U = Awaited<ReturnType<T>>>(
    callback: T,
    created?: (err: any | null, value?: U) => void
) {
    const [error, setError] = useState<string>();
    const [loading, setLoading] = useState(false);
    const [value, setValue] = useState<U>();
    async function post(...args: Parameters<T>) {
        setLoading(true);
        setError(undefined);
        try {
            const response = await callback(...args);
            setValue(response);
            if (created) {
                created(null, response);
            }
        } catch (err: any) {
            setError(err.message);
            if (created) {
                created(err);
            }
        }
        setLoading(false);
    }
    post.loading = loading;
    post.value = value;
    post.error = error;
    return post;
}
