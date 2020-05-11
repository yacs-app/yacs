declare module "react-long";
type ShareData = {
    title? : string;
    text? : string;
    url? : string;
    files?: ReadonlyArray<File>;
};

interface Navigator
{
    share? : (data? : ShareData) => Promise<void>;
    canShare?: (data?: ShareData) => boolean;
}

declare module "*.mp3" {
	const value: string;
	export = value;
}
declare module "*.png" {
	const value: string;
	export = value;
}
declare module "*.jpeg" {
	const value: string;
	export = value;
}
declare module "*.svg" {
    const value: React.FC<React.SVGProps<SVGSVGElement>>;
	export default value;
}