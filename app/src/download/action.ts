import Axios from "axios";
import { type IDownload, Types } from "./type";
import shortid from "shortid";
import { store } from "../store";

export const add = async (path: string, filename: string) => {
    const id = shortid();
    const source = Axios.CancelToken.source();
    const payload: IDownload = {
        id,
        name: filename,
        source,
        total: 0,
        downloaded: 0,
    };
    store.dispatch({
        type: Types.ADD,
        payload,
    });
    const { data } = await Axios.get(path, {
        responseType: "blob",
        cancelToken: source.token,
        onDownloadProgress(event) {
            store.dispatch({
                type: Types.UPDATE,
                payload: { id, downloaded: event.loaded, total: event.total },
            });
        },
    });
    const url = URL.createObjectURL(new Blob([data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    store.dispatch({
        type: Types.REMOVE,
        payload,
    });
};

export const cancel = (downloader: IDownload) => {
    downloader.source.cancel();
    store.dispatch({
        type: Types.REMOVE,
        payload: downloader,
    });
};
