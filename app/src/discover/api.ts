import axios from "axios";
import { UsersSchema } from "@yacs/dto/proto/user";
import { request } from "src/helpers/request";
import { userSchemaToUser } from "src/user/schema-converter";
import type { IFilter } from "./types";
import { isIOS } from "src/device";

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

const LOCATION_TIMEOUT = 15000;
const LOCATION_MAX_AGE = 5 * 60 * 1000;

export type LocationPermission = PermissionState;

export type PermissionListener = (state: LocationPermission) => void;

export function locationDeniedMessage() {
  return isIOS
    ? "Location is turned off for this app. Open Settings → Privacy & Security → Location Services → Safari Websites, choose “While Using the App”, then try again."
    : "Location is blocked for this site. Allow it in your browser's site settings, then try again.";
}

function locationMessage(error: GeolocationPositionError) {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return locationDeniedMessage();
    case error.POSITION_UNAVAILABLE:
      return "Couldn't find your location. Check that Location Services are on and try again.";
    default:
      return "Finding your location took too long. Try again.";
  }
}

export function getLocation() {
  if (!navigator.geolocation) {
    return Promise.reject(new Error("Location isn't supported on this device"));
  }
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, (error) => reject(new Error(locationMessage(error))), {
      timeout: LOCATION_TIMEOUT,
      maximumAge: LOCATION_MAX_AGE,
    });
  });
}

export async function getLocationPermission(): Promise<LocationPermission> {
  if (!navigator.permissions) {
    return "prompt";
  }
  try {
    return (await navigator.permissions.query({ name: "geolocation" })).state;
  } catch {
    return "prompt";
  }
}

export async function watchLocationPermission(onChange: PermissionListener) {
  if (!navigator.permissions) {
    return undefined;
  }
  try {
    const status = await navigator.permissions.query({ name: "geolocation" });
    const listener = () => onChange(status.state);
    status.addEventListener("change", listener);
    return () => status.removeEventListener("change", listener);
  } catch {
    return undefined;
  }
}

export function updateLocation(coords: GeolocationPosition["coords"]) {
  return allowDiscoverable(coords);
}
