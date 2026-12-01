import type { PropsWithChildren, ReactNode } from "react";
import {
  ChatBubbleOutlineRounded as ChatIcon,
  Explore as DiscoverIcon,
  SettingsOutlined as SettingsIcon,
} from "src/components/icons";
import { Tooltip, cn } from "src/components/ui";
import { Link, useLocation } from "react-router";
import { LoadingBarContainer } from "react-top-loading-bar";
import { colors } from "src/theme";
import LogoIcon from "../assets/logo.svg?react";

interface RailLinkProps {
  to: string;
  label: string;
  active: boolean;
  icon: ReactNode;
}

function RailLink({ to, label, active, icon }: RailLinkProps) {
  return (
    <Tooltip title={label} placement="right">
      <Link
        to={to}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "grid size-11 place-items-center rounded-2xl transition-colors",
          active ? "bg-primary-soft text-primary-dark" : "text-muted hover:bg-canvas hover:text-ink",
        )}
      >
        {icon}
      </Link>
    </Tooltip>
  );
}

export function DesktopApp(props: PropsWithChildren) {
  const { pathname } = useLocation();
  const section = pathname.startsWith("/settings") ? "settings" : pathname.startsWith("/discover") ? "discover" : "chats";
  return (
    <LoadingBarContainer props={{ color: colors.primary, height: 2 }}>
      <div
        aria-hidden
        className="titlebar-drag fixed top-0 z-1000 h-[env(titlebar-area-height,0px)] w-[env(titlebar-area-width,0px)] left-[env(titlebar-area-x,0px)]"
      />
      <div className="h-full pt-[env(titlebar-area-height,0px)] 2xl:py-6 2xl:pt-[max(1.5rem,env(titlebar-area-height,0px))]">
        <main className="flex h-full overflow-hidden bg-surface 2xl:mx-auto 2xl:max-w-384 2xl:rounded-3xl 2xl:border 2xl:border-line 2xl:shadow-xl">
          <aside className="flex w-18 shrink-0 flex-col items-center gap-2 border-r border-line py-4">
            <Link to="/" aria-label="YACS home" className="mb-4 grid size-11 place-items-center">
              <LogoIcon className="size-8" />
            </Link>
            <RailLink to="/" label="Chats" active={section === "chats"} icon={<ChatIcon fontSize="small" />} />
            <RailLink to="/discover" label="Discover" active={section === "discover"} icon={<DiscoverIcon fontSize="small" />} />
            <div className="flex-1" />
            <RailLink to="/settings" label="Settings" active={section === "settings"} icon={<SettingsIcon fontSize="small" />} />
          </aside>
          <div className="h-full min-w-0 flex-1 overflow-y-auto">{props.children}</div>
        </main>
      </div>
    </LoadingBarContainer>
  );
}
