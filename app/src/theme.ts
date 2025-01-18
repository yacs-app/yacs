import { createTheme } from "@mui/material";

export const colors = {
  primary: "#34495E",
};

export const theme = createTheme({
  components: {
    MuiTextField: {
      defaultProps: {
        variant: "standard",
      },
    },
  },
  palette: {
    text: {},
    primary: {
      main: colors.primary,
    },
  },
});
