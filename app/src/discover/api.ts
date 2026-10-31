import axios from "axios";
import type { IUser } from "../user/types";
import type { IFilter } from "./types";

export async function fetchUsers(query: IFilter) {
  const { data } = await axios.get<IUser[]>("/api/discover/users", { params: query });
  return data;
}

export async function allowDiscoverable(coords: GeolocationPosition["coords"]) {
  const { data } = await axios.put("/api/profile/searchable", {
    lat: coords.latitude,
    lng: coords.longitude,
  });
  return data;
}

export async function disallowDiscoverable() {
  const { data } = await axios.put("/api/profile", {
    "discover.enabled": false,
  });
  return data;
}

export function getLocation() {
  if (!navigator.geolocation) {
    throw new Error("Not supported");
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
