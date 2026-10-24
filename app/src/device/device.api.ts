import Axios from "axios";
import type { IDevice as DeviceProps } from "../profile/types";

interface DeviceRegistration {
  token: string;
  device: IDevice;
}

export interface IDevice extends DeviceProps {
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
  const { data } = await Axios.post<DeviceRegistration>(`/api/devices`).catch((err) => {
    throw err.response?.data ? new Error(err.response.data) : err;
  });
  return data;
}
