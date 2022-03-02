import Axios from "axios";
import { IDevice as DeviceProps } from "../../store/profile/types";

export interface IDevice extends DeviceProps {
    _id: string;
    ip: string;
    name: string;
}

export async function fetchDevices() {
    const { data } = await Axios.get<IDevice[]>("/api/devices").catch((err) => {
        throw err.response?.data ? new Error(err.response.data) : err;
    });
    return data;
}

export async function removeDevice(id: string) {
    const { data } = await Axios.delete<IDevice[]>(`/api/devices/${id}`).catch((err) => {
        throw err.response?.data ? new Error(err.response.data) : err;
    });
    return data;
}

export async function createDevice() {
    const { data } = await Axios.post<{ token: string; device: IDevice }>(`/api/devices`).catch((err) => {
        throw err.response?.data ? new Error(err.response.data) : err;
    });
    return data;
}
