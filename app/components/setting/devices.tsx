import React, { useEffect, useState } from "react";
import Axios from "axios";

const fetchDevices = async () => {
    const { data } = await Axios.get<any[]>("/api/devices");
    return data;
};

export default function Devices() {
    const [devices, setDevices] = useState<any[]>([]);
    useEffect(() => {
        fetchDevices().then(setDevices);
    }, []);
    return (
        <div>My Devices</div>
    );
}
