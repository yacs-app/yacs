import { useState, type MouseEvent } from "react";
import {
  Dialog,
  CircularProgress as Progress,
  Fab,
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Tooltip,
} from "src/components/ui";
import {
  TravelExplore as DiscoverIcon,
  Add as AddIcon,
  EditOutlined as NewChatIcon,
  GroupAddOutlined as GroupIcon,
  PersonSearchOutlined as ConnectIcon,
} from "src/components/icons";
import { AddGroup } from "./groups";
import { ConnectForm } from "./connect-form";
import { DiscoverPermission } from "../../discover/components/permission";
import { useNavigate } from "react-router";
import { useProfile } from "../../profile/profile.hooks";

interface IProps {
  onNewChat(): any;
  variant?: "fab" | "icon";
}

export function Launcher({ onNewChat, variant = "fab" }: IProps) {
  const [profile] = useProfile();
  const [loading, setLoader] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [addGroup, setAddGroup] = useState(false);
  const [connect, setConnect] = useState(false);
  const [discoverPermission, setDiscoverPermission] = useState(false);
  const router = useNavigate();

  function close() {
    return setAnchor(null);
  }
  function open(e: MouseEvent<HTMLElement>) {
    return setAnchor(e.currentTarget);
  }
  function choose(action: () => void) {
    return () => {
      close();
      action();
    };
  }

  async function handleAdd() {
    setLoader(true);
    await onNewChat();
    setLoader(false);
    close();
  }

  function handleDiscover() {
    if (profile.discover.enabled) {
      router("/discover");
    } else {
      setDiscoverPermission(true);
    }
  }

  const trigger =
    variant === "fab" ? (
      <Fab color="primary" aria-label="Start a conversation" onClick={open} className="absolute! bottom-6 right-6 z-[100]">
        <AddIcon />
      </Fab>
    ) : (
      <Tooltip title="Start a conversation">
        <IconButton
          aria-label="Start a conversation"
          onClick={open}
          className="bg-primary! text-white! hover:bg-primary-dark!"
          size="small"
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    );

  return (
    <>
      {trigger}
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        anchorOrigin={variant === "fab" ? { vertical: "top", horizontal: "right" } : { vertical: "bottom", horizontal: "right" }}
        transformOrigin={
          variant === "fab" ? { vertical: "bottom", horizontal: "right" } : { vertical: "top", horizontal: "right" }
        }
        slotProps={{ paper: { className: "min-w-60 mt-2!" } }}
      >
        <MenuItem disabled={loading} onClick={handleAdd}>
          <ListItemIcon>{loading ? <Progress size={18} /> : <NewChatIcon fontSize="small" />}</ListItemIcon>
          <ListItemText primary="New chat" secondary="Share a link to connect" />
        </MenuItem>
        <MenuItem onClick={choose(() => setAddGroup(true))}>
          <ListItemIcon>
            <GroupIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="New group" />
        </MenuItem>
        <MenuItem onClick={choose(() => setConnect(true))}>
          <ListItemIcon>
            <ConnectIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Connect" secondary="@username or invite code" />
        </MenuItem>
        <MenuItem onClick={choose(handleDiscover)}>
          <ListItemIcon>
            <DiscoverIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Find people nearby" />
        </MenuItem>
      </Menu>
      <Dialog title="Let's get the party started" fullWidth open={addGroup} onClose={() => setAddGroup(false)}>
        <AddGroup onClose={() => setAddGroup(false)} />
      </Dialog>
      <Dialog title="Connect" fullWidth open={connect} onClose={() => setConnect(false)}>
        <ConnectForm onClose={() => setConnect(false)} />
      </Dialog>
      <DiscoverPermission open={discoverPermission} onClose={() => setDiscoverPermission(false)} />
    </>
  );
}
