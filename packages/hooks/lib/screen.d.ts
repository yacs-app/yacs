declare const breakpoints: {
    mobile: number;
    tablet: number;
};
export declare type Breakpoint = keyof typeof breakpoints;
export declare function useScreen(type: Breakpoint): boolean;
export {};
