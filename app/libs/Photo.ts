/* eslint-disable max-classes-per-file,no-unused-expressions */

export default class Photo {
    static async createFromFile(file: File) {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        const dataURL = await new Promise<string | null>((res, reject) => {
            reader.onload = () => res(reader.result as string);
            reader.onerror = () => reject(reader.error);
        });
        if (!dataURL) {
            return null;
        }
        const i = new Image();
        i.src = dataURL;
        await new Promise<void>((rs) => {
            i.onload = () => rs();
        });
        return new this(i, file.name, file.type, file.size);
    }

    height: number;

    width: number;

    ratio: number;

    portrait: boolean;

    constructor(
        public readonly image: HTMLImageElement,
        public readonly name: string,
        public readonly type: string,
        public readonly size: number,
    ) {
        this.height = image.naturalHeight;
        this.width = image.naturalWidth;
        this.ratio = this.width / this.height;
        this.portrait = this.width < this.height;
    }

    scaleImage(targetwidth: number, targetheight: number, fLetterBox: boolean) {
        const result = {
            left: 0,
            top: 0,
            width: 0,
            height: 0,
            fScaleToTargetWidth: true,
        };
        const srcwidth = this.width;
        const srcheight = this.height;
        if (srcwidth <= 0 || srcheight <= 0 || targetwidth <= 0 || targetheight <= 0) {
            return result;
        }

        // scale to the target width
        const scaleX1 = targetwidth;
        const scaleY1 = (srcheight * targetwidth) / srcwidth;

        // scale to the target height
        const scaleX2 = (srcwidth * targetheight) / srcheight;
        const scaleY2 = targetheight;

        // now figure out which one we should use
        let fScaleOnWidth = scaleX2 > targetwidth;
        if (fScaleOnWidth) {
            fScaleOnWidth = fLetterBox;
        } else {
            fScaleOnWidth = !fLetterBox;
        }

        if (fScaleOnWidth) {
            result.width = Math.floor(scaleX1);
            result.height = Math.floor(scaleY1);
            result.fScaleToTargetWidth = true;
        } else {
            result.width = Math.floor(scaleX2);
            result.height = Math.floor(scaleY2);
            result.fScaleToTargetWidth = false;
        }
        result.left = Math.floor((targetwidth - result.width) / 2);
        result.top = Math.floor((targetheight - result.height) / 2);

        return result;
    }

    resize(width: number, height: number, fit: boolean = false) {
        const canvas = document.createElement("canvas");
        const scale = this.scaleImage(width, height, fit);
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")?.drawImage(this.image, scale.left, scale.top, scale.width, scale.height);
        return new CanvasOutput(canvas, this.type);
    }

    compress(max: number) {
        const canvas = document.createElement("canvas");
        let height = this.height;
        let width = this.width;
        if (this.portrait) {
            if (height > max) {
                height = max;
                width = height * this.ratio;
            }
        } else if (width > max) {
            width = max;
            height = width / this.ratio;
        }
        canvas.height = height;
        canvas.width = width;
        canvas.getContext("2d")?.drawImage(this.image, 0, 0, width, height);
        return new CanvasOutput(canvas, this.type);
    }

    crop() {
        const cvs = document.createElement("canvas");
        cvs.width = this.image.naturalWidth;
        cvs.height = this.image.naturalHeight;
        cvs.getContext("2d")?.drawImage(this.image, 0, 0);
        return cvs;
    }
}

export class CanvasOutput {
    constructor(
        public readonly canvas: HTMLCanvasElement,
        public readonly type: string,
    ) {}

    url(quality: number) {
        return this.canvas.toDataURL(this.type, quality / 100);
    }

    blob(quality: number) {
        return new Promise<Blob | null>((r) => {
            this.canvas.toBlob(r, this.type, quality / 100);
        });
    }
}
