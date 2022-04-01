export function toPlainObject(data: any): any {
    if (!data) {
        return data;
    }

    if (data.toJSON) {
        data = data.toJSON();
    }

    if (Array.isArray(data)) {
        return data.map(toPlainObject);
    }

    if (typeof data === "object") {
        const newData: any = {};
        for (const i in data) {
            const row = toPlainObject(data[i]);
            if (row === undefined) {
                continue;
            }
            newData[i] = row;
        }

        return newData;
    }
    return data;
}
