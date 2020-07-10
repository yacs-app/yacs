class Storage {
    put() {
        return this;
    }

    remove() {
        return this;
    }
}

export default function storage() {
    return new Storage();
}
