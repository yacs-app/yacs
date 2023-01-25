export async function toArray<T>(iterator: AsyncIterableIterator<T>) {
    const items: T[] = [];
    for await (const item of iterator) {
        items.push(item);
    }
    return items;
}
