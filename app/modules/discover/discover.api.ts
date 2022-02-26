import Axios from "axios";

export async function allowDiscoverable(geo: GeolocationPosition) {
    const { data } = await Axios.put("/api/profile/searchable", {
        lat: geo.coords.latitude,
        lng: geo.coords.longitude
    });
    return data;
}
