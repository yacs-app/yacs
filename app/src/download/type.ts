import { type CancelTokenSource } from "axios";

export enum Types {
    ADD = "downloads/add",
    REMOVE = "downloads/remove",
    UPDATE = "downloads/update",
}

export interface IDownload {
    id: string;
    name: string;
    total: number;
    downloaded: number;
    source: CancelTokenSource;
}

interface IAdd {
    type: Types.ADD;
    payload: IDownload;
}

interface IRemove {
    type: Types.REMOVE;
    payload: IDownload;
}

interface IUpdate {
    type: Types.UPDATE;
    payload: Partial<IDownload>;
}

export type DownloadActionTypes = IAdd | IRemove | IUpdate;
export type IDownloadState = IDownload[];
