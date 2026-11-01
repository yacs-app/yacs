import type { ReactNode } from "react";
import { Tooltip } from "src/components/ui";
import { BoltRounded as P2PIcon, CloudSyncOutlined as RelayIcon, StorageRounded as ServerIcon } from "src/components/icons";
import type { IConversation } from "src/conversation/types";
import { useActiveTransport } from "../hooks";
import type { Transport } from "../transport";

interface TransportInfo {
  icon: ReactNode;
  label: string;
  title: string;
}

const transports: Record<Transport, TransportInfo> = {
  p2p: {
    icon: <P2PIcon sx={{ fontSize: 14 }} />,
    label: "P2P",
    title: "Peer-to-peer: messages go straight to their device, not through the server",
  },
  relay: {
    icon: <RelayIcon sx={{ fontSize: 14 }} />,
    label: "Relay",
    title: "Relayed live over WebSocket: the server passes messages on without storing them",
  },
  server: {
    icon: <ServerIcon sx={{ fontSize: 14 }} />,
    label: "Stored",
    title: "Sent over WebSocket and stored in MongoDB until they are online",
  },
};

const GROUP_TITLE = "Sent over WebSocket and stored in MongoDB";

interface TransportBadgeProps {
  conversation: IConversation;
}

export function TransportBadge({ conversation }: TransportBadgeProps) {
  const transport = useActiveTransport(conversation);
  if (!transport) {
    return null;
  }
  const { icon, label, title } = transports[transport];
  return (
    <Tooltip title={conversation.isGroup ? GROUP_TITLE : title}>
      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-px text-[11px] font-semibold text-primary">
        {icon}
        {label}
      </span>
    </Tooltip>
  );
}
