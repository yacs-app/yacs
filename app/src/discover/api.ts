import axios from "axios";
import { UsersSchema } from "@yacs/dto/proto/user";
import { request } from "src/helpers/request";
import { userSchemaToUser } from "src/user/schema-converter";
import type { IFilter } from "./types";

export async function fetchUsers(query: IFilter) {
  const [users] = await request.get("/api/discover/users", UsersSchema, { params: query });
  return users.data.map(userSchemaToUser);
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
