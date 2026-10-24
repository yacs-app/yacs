import { useEffect, useState } from "react";
import Axios from "axios";

async function fetchDevices() {
  const { data } = await Axios.get<any[]>("/api/devices");
  return data;
}

export function Devices() {
  const [, setDevices] = useState<any[]>([]);
  useEffect(() => {
    fetchDevices().then(setDevices);
  }, []);
  return <div>My Devices</div>;
}
