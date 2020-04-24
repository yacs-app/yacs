export default class Photo {
	static async createFromFile(file: File) {
		const reader = new FileReader();
		reader.readAsDataURL(file);
		const dataURL = await new Promise<string | null>((res) => {
			reader.onload = (e) => res(e.target?.result as any);
		});
		if (!dataURL) {
			return null;
		}
		const i = new Image();
		i.src = dataURL;
		await new Promise((rs) => {
			i.onload = () => rs();
		});
		return new this(i, file.name, file.type, file.size);
	}
	public readonly canvas: HTMLCanvasElement;
	private isDrawn = false;
	constructor(
		public readonly image: HTMLImageElement,
		public readonly name: string,
		public readonly mime: string,
		public readonly size: number) {
			this.canvas = document.createElement("canvas");
	}
	
	scaleImage(srcwidth: number, srcheight: number, targetwidth: number, targetheight: number, fLetterBox: boolean) {
		const result = {
			left: 0,
			top: 0,
			width: 0,
			height: 0,
			fScaleToTargetWidth: true
		};
	
		if ((srcwidth <= 0) || (srcheight <= 0) || (targetwidth <= 0) || (targetheight <= 0)) {
			return result;
		}
	
		// scale to the target width
		var scaleX1 = targetwidth;
		var scaleY1 = (srcheight * targetwidth) / srcwidth;
	
		// scale to the target height
		var scaleX2 = (srcwidth * targetheight) / srcheight;
		var scaleY2 = targetheight;
	
		// now figure out which one we should use
		var fScaleOnWidth = (scaleX2 > targetwidth);
		if (fScaleOnWidth) {
			fScaleOnWidth = fLetterBox;
		}
		else {
		   fScaleOnWidth = !fLetterBox;
		}
	
		if (fScaleOnWidth) {
			result.width = Math.floor(scaleX1);
			result.height = Math.floor(scaleY1);
			result.fScaleToTargetWidth = true;
		}
		else {
			result.width = Math.floor(scaleX2);
			result.height = Math.floor(scaleY2);
			result.fScaleToTargetWidth = false;
		}
		result.left = Math.floor((targetwidth - result.width) / 2);
		result.top = Math.floor((targetheight - result.height) / 2);
	
		return result;
	}
	
	resize(width: number, height: number, fit: boolean = false) {
		const scale = this.scaleImage(
			this.image.naturalWidth,
			this.image.naturalHeight,
			width, height, fit
		)
		console.log({fit});
		this.canvas.width = width;
		this.canvas.height = height;
		this.canvas.getContext("2d")?.drawImage(
			this.image, scale.left, scale.top, scale.width, scale.height
		);
		this.isDrawn = true;
		return this;
	}
	
	draw() {
		this.canvas.width = this.image.naturalWidth,
		this.canvas.height = this.image.naturalHeight,
		this.canvas.getContext("2d")?.drawImage(
			this.image, 0, 0
		);
	}
	
	crop() {
		const cvs = this.canvas;
		cvs.width = this.image.naturalWidth;
		cvs.height = this.image.naturalHeight;
		cvs.getContext("2d")?.drawImage(this.image, 0, 0);
		this.isDrawn = true;
		return cvs;
	}
	
	async blob(quality: number) {
		if (!this.isDrawn) {
			this.draw();
		}
		return new Promise<Blob | null>((r) => {
			this.canvas.toBlob(r, this.mime, quality / 100);
		});
	}
	
	url(quality: number) {
		if (!this.isDrawn) {
			this.draw();
		}
		return this.canvas.toDataURL(this.mime, quality / 100);
	}
}
