type Data = Record<string, any>;

const data: Data = {};
const prefix = "YACS_STORAGE_";
const save = (d: Data) => {
    localStorage.setItem(prefix, JSON.stringify(d));
};

const set = (key: string, value: any) => {
    data[key] = value;
    save(data);
};

const add = (key: string, value: any) => {
    if (key in data) {
        data[key].push(value);
        save(data);
        return;
    }
    data[key] = [value];
};

const get = (key: string) => data[key];

const contains = (key: string, value: any): boolean => {
    if (!has(key)) {
        return false;
    }
    return data[key].includes(value);
};

const has = (key: string) => key in data;

export default {
    set,
    get,
    add,
    contains,
};
