export const dateToJson = (data: any) => {
    Object.keys(data).forEach((x) => {
        if (data[x] instanceof Date) {
            data[x] = data[x].toJSON();
        }
    });
    return data;
};
