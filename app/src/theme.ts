import { createTheme, alpha } from "@mui/material";

export const colors = {
  primary: "#0D9488",
  primaryDark: "#0F766E",
  primaryLight: "#CCFBF1",
  canvas: "#F4F6F8",
  surface: "#FFFFFF",
  ink: "#0F172A",
  muted: "#64748B",
  line: "#E5E8EC",
};

export const fontFamily = `"Plus Jakarta Sans Variable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;

export const theme = createTheme({
  cssVariables: true,
  shape: { borderRadius: 12 },
  palette: {
    primary: { main: colors.primary, dark: colors.primaryDark, light: colors.primaryLight, contrastText: "#fff" },
    secondary: { main: "#F97362" },
    success: { main: "#22C55E" },
    error: { main: "#EF4444" },
    background: { default: colors.canvas, paper: colors.surface },
    text: { primary: colors.ink, secondary: colors.muted },
    divider: colors.line,
  },
  typography: {
    fontFamily,
    button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
    h6: { fontWeight: 700, letterSpacing: "-0.01em" },
  },
  components: {
    MuiTextField: {
      defaultProps: { variant: "outlined", size: "small" },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 12, backgroundColor: colors.surface },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 999, paddingInline: 18 } },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: "inherit" },
      styleOverrides: {
        root: { backgroundColor: colors.surface, color: colors.ink, borderBottom: `1px solid ${colors.line}` },
      },
    },
    MuiFab: {
      styleOverrides: {
        root: { boxShadow: `0 10px 24px -6px ${alpha(colors.primary, 0.55)}` },
      },
    },
    MuiPaper: {
      styleOverrides: { rounded: { borderRadius: 16 } },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 20 } },
    },
    MuiDrawer: {
      styleOverrides: { anchorBottom: { borderTopLeftRadius: 20, borderTopRightRadius: 20 } },
    },
    MuiMenu: {
      styleOverrides: {
        paper: { borderRadius: 14, border: `1px solid ${colors.line}`, boxShadow: "0 12px 32px -12px rgb(15 23 42 / 0.25)" },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: colors.ink, borderRadius: 8, fontSize: 12, fontWeight: 500, padding: "6px 10px" },
        arrow: { color: colors.ink },
      },
    },
    MuiAccordion: {
      defaultProps: { disableGutters: true, elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: `1px solid ${colors.line}`,
          marginBottom: 12,
          "&:before": { display: "none" },
          "&:first-of-type, &:last-of-type": { borderRadius: 16 },
        },
      },
    },
    MuiAccordionSummary: {
      styleOverrides: {
        root: { minHeight: 56, paddingInline: 20 },
        content: { alignItems: "center", gap: 12, fontWeight: 600 },
      },
    },
    MuiAccordionDetails: {
      styleOverrides: { root: { paddingInline: 20, paddingBottom: 20 } },
    },
    MuiListItemButton: {
      styleOverrides: { root: { borderRadius: 14 } },
    },
    MuiAvatar: {
      styleOverrides: { root: { fontWeight: 600, fontSize: 15 } },
    },
    MuiBadge: {
      styleOverrides: { dot: { boxShadow: `0 0 0 2px ${colors.surface}` } },
    },
  },
});
