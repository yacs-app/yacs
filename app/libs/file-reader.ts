class Reader {
    reader: FileReader;

    constructor(private file: File) {
        this.reader = new FileReader();
    }

    loadData() {
        return new Promise<string | ArrayBuffer | null>((res, reject) => {
            this.reader.onload = (e) => res(this.reader.result);
            this.reader.onerror = () => reject(this.reader.error);
        });
    }

    async url() {
        this.reader.readAsDataURL(this.file);
        const dataUrl = await this.loadData();
        if (!dataUrl) {
            throw new Error("Unable to read file");
        }
        return <string>dataUrl;
    }

    async text() {
        this.reader.readAsText(this.file);
        return <Promise<string | null>> this.loadData();
    }
}

export default function fileReader(file: File) {
    return new Reader(file);
}
