class Storage {
    put() {
        return this;
    }

    exists() {}

    delete() {
        return this;
    }
}

export default function storage() {
    return new Storage();
}
