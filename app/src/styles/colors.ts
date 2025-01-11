export const pallets = {
  gray: {
    main: "#BBB",
    light: "#dfdfdf",
    dark: "",
  },

  primary: {
    light: "#C9E2F8",
    main: "#34495E",
    dark: "#002747",
  },
  secondary: {
    light: "#FFBB99",
    main: "#FF5500",
    dark: "#993300",
  },
  success: {
    light: "#B7DB89",
    main: "#64A70B",
    dark: "#3C6407",
  },
  error: {
    light: "#F08F94",
    main: "#DA1E28",
    dark: "#861319",
  },
  warning: {
    light: "#FEE0AE",
    main: "#FDA416",
    dark: "#9F680E",
  },
};

type MainColors = keyof typeof pallets;
type Variations = keyof typeof pallets.primary;
export type Color = MainColors | `${MainColors}-${Variations}` | "white" | "black";
export type Colors = Record<Color, string>;

export const colors: Colors = {
  white: "#fff",
  black: "#000",
} as Colors;

for (const [name, variation] of Object.entries(pallets)) {
  (colors as any)[name] = variation.main;
  (colors as any)[`${name}-main`] = variation.main;
  (colors as any)[`${name}-light`] = variation.light;
  (colors as any)[`${name}-dark`] = variation.dark;
}
