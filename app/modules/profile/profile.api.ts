import axios from "axios";

export async function fetchLabels() {
    const { data } = await axios.get<string[]>("/api/profile/labels");
    return data;
}
