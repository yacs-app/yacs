declare module "react-long";
declare module "*.mp3" {
    const value: string;
    export = value;
}
declare module "*.wav" {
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
declare module "*.webp" {
    const value: string;
    export = value;
}

declare module "*.svg" {
    const value: React.FC<React.SVGProps<SVGSVGElement>>;
    export default value;
}

type Optional<T, K extends keyof T> = Partial<T> & Omit<T, K>;

type AtLeast<T, K extends keyof T> = Partial<T> & Pick<T, K>;
