import axios from "axios";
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
  const { data } = await axios.get<IDevice[]>("/api/devices");
  return data;
}

export async function removeDevice(id: string) {
  const { data } = await axios.delete<IDevice[]>(`/api/devices/${id}`);
  return data;
}

export async function createDevice() {
  const { data } = await axios.post<DeviceRegistration>(`/api/devices`);
  return data;
}
