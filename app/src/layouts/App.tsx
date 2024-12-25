import React, { useState, useMemo } from "react";
import makeStyles from "@mui/styles/makeStyles";
import { connect } from "react-redux";
import type { AppState } from "../store";
import type { INotification } from "../notification/types";
import * as notificationAction from "../notification/notification.action";
import { useNavigate } from "react-router";
import {
    Notifications as NotificationsIcon,
    Close as CloseIcon,
    Call as CallIcon,
    Search as SearchIcon,
    ArrowBack as BackIcon,
    Menu as MenuIcon,
} from "ui/icons";
import {
    MenuItem,
    IconButton,
    Badge,
    Menu,
    AppBar,
    Divider,
    InputBase,
    ListItemText,
    ListItemSecondaryAction,
    Typography,
    Toolbar,
    Time,
    ListItemButton,
} from "ui";

import "./app.scss";

interface ISearchProps {
    active: boolean;
    onSearch: (text: string) => void;
}

const styles = {
    search: {
        backgroundColor: "rgba(255,255,255, 0.3)",
        borderRadius: 3,
        flex: 1,
        color: "#fff",
        padding: "2px 15px",
    },
};
function Search(props: ISearchProps) {
    if (!props.active) {
        return null;
    }
    return <InputBase autoFocus onChange={(e) => props.onSearch(e.target.value)} style={styles.search} placeholder="Search" />;
}

const useStyles = makeStyles((theme: any) => ({
    root: {
        flexGrow: 1,
    },
    menuButton: {
        marginRight: theme.spacing(2),
    },
    title: {
        flexGrow: 1,
    },
}));

interface IProps {
    children: React.ReactNode;
    title?: string;
    notifications: INotification[];
    dispatch: any;
    header?: React.ReactNode;
    noControls?: boolean;
    root?: boolean;
    className?: string;
    onSearch?: (query: string) => void;
    onBack?: () => void;
    onCall?: () => void;
}

const handleNotification = (history: any, n: INotification) => {
    if (!n.uri) {
        return;
    }
    history.replace(n.uri);
};

function App(props: IProps) {
    const [notifyEl, setNotifyEl] = useState<any>(null);
    const [isSearchActive, setSearchActive] = useState(false);
    const history = useNavigate();
    const classes = useStyles();

    const handleBack = () => {
        history("/", { replace: true });
    };

    const btnAction = useMemo(() => {
        if (props.noControls) {
            return null;
        }
        if (props.root) {
            return (
                <IconButton
                    onClick={() => history("/setting")}
                    edge="start"
                    className={classes.menuButton}
                    color="inherit"
                    aria-label="menu"
                >
                    <MenuIcon />
                </IconButton>
            );
        }

        return (
            <IconButton
                onClick={props.onBack ?? handleBack}
                edge="start"
                className={classes.menuButton}
                color="inherit"
                aria-label="menu"
            >
                <BackIcon />
            </IconButton>
        );
    }, []);

    const handleSearchState = () => {
        if (isSearchActive) {
            props.onSearch!("");
        }
        setSearchActive(!isSearchActive);
    };
    return (
        <section className={`main ${props.className || ""}`}>
            <AppBar position="static">
                <Toolbar>
                    {btnAction}
                    {!isSearchActive &&
                        (props.header ? (
                            <div className={classes.title}>{props.header}</div>
                        ) : (
                            <Typography variant="h6" className={classes.title}>
                                {props.title}
                            </Typography>
                        ))}
                    <Search active={isSearchActive} onSearch={props.onSearch!} />
                    {props.onSearch && (
                        <IconButton onClick={handleSearchState} color="inherit">
                            {isSearchActive ? <CloseIcon /> : <SearchIcon />}
                        </IconButton>
                    )}
                    {!props.root && props.notifications.length > 0 && (
                        <IconButton onClick={(e) => setNotifyEl(e.target)} color="inherit">
                            <Badge badgeContent={props.notifications.length} color="secondary">
                                <NotificationsIcon />
                            </Badge>
                        </IconButton>
                    )}
                    {props.onCall && (
                        <IconButton onClick={props.onCall} color="inherit">
                            <CallIcon />
                        </IconButton>
                    )}
                </Toolbar>
                {props.notifications.length > 0 && (
                    <Menu
                        transformOrigin={{
                            vertical: "bottom",
                            horizontal: "right",
                        }}
                        anchorEl={notifyEl}
                        keepMounted
                        className="notification-menu"
                        open={Boolean(notifyEl)}
                        onClose={() => setNotifyEl(null)}
                    >
                        {props.notifications.map((n) => (
                            <div key={n.id}>
                                <ListItemButton component="button" onClick={() => handleNotification(history, n)}>
                                    <ListItemText primary={n.title} secondary={renderNotificationContent(n)} />
                                    <ListItemSecondaryAction>
                                        <IconButton
                                            onClick={() => props.dispatch(notificationAction.remove(n))}
                                            edge="end"
                                            aria-label="Close"
                                        >
                                            <CloseIcon />
                                        </IconButton>
                                    </ListItemSecondaryAction>
                                </ListItemButton>
                                <Divider />
                            </div>
                        ))}
                        <MenuItem onClick={() => props.dispatch(notificationAction.clear())}>Clear</MenuItem>
                    </Menu>
                )}
            </AppBar>
            {props.children}
        </section>
    );
}

const renderNotificationContent = (n: INotification) => (
    <span>
        <span>{n.body}</span>
        <span
            style={{
                display: "block",
                textAlign: "right",
                fontWeight: "bold",
                color: "#666",
            }}
        >
            <small>
                <Time value={n.createdAt} />
            </small>
        </span>
    </span>
);
export default connect(({ notifications }: AppState) => ({ notifications }))(React.memo(App));
