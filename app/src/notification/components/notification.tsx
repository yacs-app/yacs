import { useNotification } from "../hooks/notification";
import {
  Badge,
  Divider,
  IconButton,
  ListItemButton,
  ListItemSecondaryAction,
  ListItemText,
  Menu,
  MenuItem,
  Time,
} from "@yacs/ui";
import { Notifications as NotificationsIcon, Close as CloseIcon } from "@yacs/ui/icons";
import type { INotification } from "../types";
import { useState } from "react";

export function Notification() {
  const [notifyEl, setNotifyEl] = useState<Element | null>(null);
  const { notifications, clear, remove } = useNotification();

  const handleNotification = (history: any, n: INotification) => {
    if (!n.uri) {
      return;
    }
    history.replace(n.uri);
  };

  if (!notifications.length) return null;
  return (
    <>
      <IconButton onClick={(e) => setNotifyEl(e.target as Element)} color="inherit">
        <Badge badgeContent={notifications.length} color="secondary">
          <NotificationsIcon />
        </Badge>
      </IconButton>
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
        {notifications.map((n) => (
          <div key={n.id}>
            <ListItemButton component="button" onClick={() => handleNotification(history, n)}>
              <ListItemText primary={n.title} secondary={renderNotificationContent(n)} />
              <ListItemSecondaryAction>
                <IconButton onClick={() => remove(n)} edge="end" aria-label="Close">
                  <CloseIcon />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItemButton>
            <Divider />
          </div>
        ))}
        <MenuItem onClick={clear}>Clear</MenuItem>
      </Menu>
    </>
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
