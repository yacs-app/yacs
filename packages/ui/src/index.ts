import { TextField } from "@mui/material";

export { createTheme, ThemeProvider } from "@mui/material/styles";
export {
    Alert,
    AlertTitle,
    Snackbar,
    SnackbarProps,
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
    TooltipProps,
    ButtonBase,
    IconButton,
    TextField,
    // Avatar
    Avatar,
    // List
    List,
    ListItem,
    ListItemAvatar,
    ListItemText,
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
export * from "./text";
export * from "./dialog";
export * from "./time";
export * from "./infinite";
export * from "./long-press";
export { useForm } from "material-ui-react-form";

(TextField as any).defaultProps = {
    variant: "standard",
};
