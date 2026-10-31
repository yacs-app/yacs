type Data = Record<string, any>;

const data: Data = {};
const prefix = "YACS_STORAGE_";
function save(d: Data) {
  localStorage.setItem(prefix, JSON.stringify(d));
}

function set(key: string, value: any) {
  data[key] = value;
  save(data);
}

function add(key: string, value: any) {
  if (key in data) {
    data[key].push(value);
    save(data);
    return;
  }
  data[key] = [value];
}

function get(key: string) {
  return data[key];
}

function contains(key: string, value: any): boolean {
  if (!has(key)) {
    return false;
  }
  return data[key].includes(value);
}

function has(key: string) {
  return key in data;
}

export const storage = {
  set,
  get,
  add,
  contains,
};
