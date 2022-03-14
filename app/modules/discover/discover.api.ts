import Axios from "axios";
import { IUser } from "../../store/user/types";
import { ILabel } from "./discover.interfaces";

export async function fetchUsers() {
    try {
        const { data } = await Axios.get<IUser[]>("/api/discover/users");
        return data;
    } catch (err: any) {
        throw err.response?.data ? new Error(err.response.data) : err;
    }
}

export async function fetchUser(id: string) {
    try {
        const { data } = await Axios.get<IUser>(`/api/discover/users/${id}`);
        return data;
    } catch (err: any) {
        throw err.response?.data ? new Error(err.response.data) : err;
    }
}

export async function allowDiscoverable(coords: GeolocationPosition["coords"]) {
    const { data } = await Axios.put("/api/profile/searchable", {
        lat: coords.latitude,
        lng: coords.longitude,
    });
    return data;
}

export async function disallowDiscoverable() {
    const { data } = await Axios.put("/api/profile", {
        allowDiscover: false,
    });
    return data;
}

export async function connect(userId: string) {
    try {
        const { data } = await Axios.get<{ _id: string }>(`/api/discover/users/${userId}/connect`);
        return data;
    } catch (err: any) {
        throw err.response?.data ? new Error(err.response.data) : err;
    }
}

export function getLocation() {
    if (!navigator.geolocation) {
        return Promise.reject("Not supported");
    }
    return new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
    });
}

export async function hasPermission() {
    if (!("navigator" in window)) {
        return false;
    }
    const permission = await navigator.permissions.query({ name: "geolocation" });
    if (permission.state === "granted") {
        return true;
    }
    return false;
}

export function updateLocation(coords: GeolocationPosition["coords"]) {
    return allowDiscoverable(coords);
}

export async function fetchLabels() {
    const { data } = await Axios.get<ILabel>("/api/labels");
    return data;
}
