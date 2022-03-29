import { Types } from "mongoose";
export function toObject(data: any): any {
    if (!data) {
        return data;
    }

    if (data instanceof Types.ObjectId) {
        return data.toString();
    }

    if ("toJSON" in data) {
        data = data.toJSON();
    }

    if (Array.isArray(data)) {
        return data.map(toObject);
    }

    if (typeof data === "object") {
        const newData: any = {};
        for (const i in data) {
            const row = toObject(data[i]);
            if (row === undefined) {
                continue;
            }
            newData[i] = row;
        }

        return newData;
    }

    return data;
}
