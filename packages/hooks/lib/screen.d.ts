declare const breakpoints: {
    mobile: number;
    tablet: number;
};
export declare function useScreen(type: keyof typeof breakpoints): boolean;
export {};
