import { TextField } from "@mui/material";

export { createTheme, ThemeProvider } from "@mui/material/styles";
export {
  Alert,
  AlertTitle,
  Snackbar,
  type SnackbarProps,
  LinearProgress,
  CircularProgress,
  Container,
  Chip,
  // Accordion
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Typography,
  Tooltip,
  Toolbar,
  type TooltipProps,
  ButtonBase,
  IconButton,
  TextField,
  // List
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemIcon,
  ListItemButton,
  ListItemSecondaryAction,
  // Menu
  Menu,
  MenuItem,
  // Dialog
  DialogTitle,
  DialogActions,
  DialogContent,
  Switch,
  Box,
  Divider,
  InputBase,
  AppBar,
  TextareaAutosize,
  Checkbox,
  Modal,
  FormLabel,
  Grid,
  Card,
  Drawer,
  CardContent,
  Fab,
  FormControlLabel,
  FormGroup,
  Slider,
  // hooks
  useMediaQuery,
  useTheme,
} from "@mui/material";

export * from "./button";
export * from "./badge";
export * from "./loading";
export * from "./wait";
export * from "./tags";
export * from "./dialog";
export * from "./time";
export * from "./infinite";

(TextField as any).defaultProps = {
  // variant: "standard",
};
export * from "./long-press";
export * from "./image";
export * from "./avatar";
export * from "./cn";
