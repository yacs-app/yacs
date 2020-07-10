interface IFile {
    filename: string;
    mimetype: string;
    buffer: Buffer;
}

export default class File {
    public readonly ext: string;

    public readonly type: string;

    constructor(public readonly file: IFile) {
        this.ext = file.filename.split(".").pop()!;
        this.type = file.mimetype.split("/").shift()!;
    }
}
