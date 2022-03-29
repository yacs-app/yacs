import storage from "localforage";
const mediaStorage = storage.createInstance({
    driver: storage.INDEXEDDB,
    name: "yacs",
    storeName: "media",
});

export async function getMedia(id: string) {
    const data = await mediaStorage.getItem<ArrayBuffer>(id);
    if (!data) {
        throw new Error("Image not found");
    }
    return URL.createObjectURL(new Blob([data]));
}

export async function storeMedia(id: string, content: ArrayBuffer) {
    return mediaStorage.setItem(id, content);
}

export async function removeMedia(id: string) {
    return mediaStorage.removeItem(id);
}
