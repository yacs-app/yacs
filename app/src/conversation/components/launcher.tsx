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
  AlternateEmail as UsernameIcon,
  Add as AddIcon,
  EditOutlined as NewChatIcon,
  GroupAddOutlined as GroupIcon,
  MarkEmailReadOutlined as InvitationIcon,
} from "src/components/icons";
import { AddGroup } from "./groups";
import { AcceptCode } from "./accept-code";
import { Connect } from "./connect";
import WhatsAppIcon from "../assets/whatsapp.svg?react";
import { WhatsApp } from "./whatsapp";
import { DiscoverPermission } from "../../discover/components/permission";
import { useNavigate } from "react-router";
import { useProfile } from "../../profile/profile.hooks";
import { useScreen } from "src/hooks";

export function getPlatform() {
  if (!window.navigator?.userAgent) {
    return false;
  }
  const platforms = ["Android", "iOS"];
  for (const platform of platforms) {
    if (navigator.userAgent.includes(platform)) {
      return true;
    }
  }
  return false;
}

interface IProps {
  onNewChat(): any;
  variant?: "fab" | "icon";
}

export function Launcher({ onNewChat, variant = "fab" }: IProps) {
  const [profile] = useProfile();
  const [loading, setLoader] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [addGroup, setAddGroup] = useState(false);
  const [username, setUsername] = useState(false);
  const [invitation, setInvitation] = useState(false);
  const [whatsApp, setWhatsApp] = useState(false);
  const [discoverPermission, setDiscoverPermission] = useState(false);
  const router = useNavigate();
  const isPhone = useScreen("mobile");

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
        <MenuItem onClick={choose(() => setInvitation(true))}>
          <ListItemIcon>
            <InvitationIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Accept invitation" />
        </MenuItem>
        <MenuItem onClick={choose(() => setUsername(true))}>
          <ListItemIcon>
            <UsernameIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Add by username" />
        </MenuItem>
        <MenuItem onClick={choose(handleDiscover)}>
          <ListItemIcon>
            <DiscoverIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Find people nearby" />
        </MenuItem>
        {isPhone && (
          <MenuItem onClick={choose(() => setWhatsApp(true))}>
            <ListItemIcon>
              <WhatsAppIcon className="size-4.5 fill-current" />
            </ListItemIcon>
            <ListItemText primary="Invite via WhatsApp" />
          </MenuItem>
        )}
      </Menu>
      <Dialog title="Let's get the party started" fullWidth open={addGroup} onClose={() => setAddGroup(false)}>
        <AddGroup onClose={() => setAddGroup(false)} />
      </Dialog>
      <Dialog title="Seems like people liked your vibe!" fullWidth open={invitation} onClose={() => setInvitation(false)}>
        <AcceptCode onClose={() => setInvitation(false)} />
      </Dialog>
      <Dialog title="Oh! you have friends?" fullWidth open={username} onClose={() => setUsername(false)}>
        <Connect onClose={() => setUsername(false)} />
      </Dialog>
      <WhatsApp open={whatsApp} onClose={() => setWhatsApp(false)} />
      <DiscoverPermission open={discoverPermission} onClose={() => setDiscoverPermission(false)} />
    </>
  );
}
