declare module "react-long";
declare module "peer-file";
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