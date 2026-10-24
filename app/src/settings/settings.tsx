import { useState, type HTMLProps, type ReactNode } from "react";
import { connect } from "react-redux";
import AppInstall from "../app/components/install";
import { Notifications } from "./notifications";
import { Profile } from "./profile";
import { Account } from "./account";
import { PublicProfile } from "./public-profile";
import {
  Loading,
  Accordion as ExpansionPanel,
  Button,
  AccordionDetails as ExpansionPanelDetails,
  AccordionSummary as ExpansionPanelSummary,
} from "src/ui";
import type { IProfile } from "../profile/types";
import { DiscoverProfileSetting } from "../discover/components/profile-setting";
import { Devices } from "../device/components/device";
import {
  DevicesRounded as DeviceIcon,
  PublicRounded as PublicIcon,
  NearMeOutlined as NearbyIcon,
  ManageAccountsOutlined as AccountIcon,
  PersonOutlineRounded as UserIcon,
  NotificationsNoneRounded as NotificationIcon,
  ExpandMore as ExpandMoreIcon,
} from "src/ui/icons";
import type { AppState } from "../store";

interface IProps {
  user?: IProfile;
}

interface ISection {
  title: string;
  icon: ReactNode;
  content: ReactNode;
  defaultExpanded?: boolean;
}

function Setting(props: IProps) {
  if (!props.user) {
    return <Loading />;
  }
  const sections: ISection[] = [
    { title: "Profile", icon: <UserIcon fontSize="small" />, content: <Profile user={props.user} />, defaultExpanded: true },
    { title: "Public profile", icon: <PublicIcon fontSize="small" />, content: <PublicProfile user={props.user} /> },
    { title: "Find people nearby", icon: <NearbyIcon fontSize="small" />, content: <DiscoverProfileSetting user={props.user} /> },
    { title: "Notifications", icon: <NotificationIcon fontSize="small" />, content: <Notifications user={props.user} /> },
    { title: "Devices", icon: <DeviceIcon fontSize="small" />, content: <Devices /> },
    { title: "Account", icon: <AccountIcon fontSize="small" />, content: <Account user={props.user} /> },
  ];
  return (
    <>
      <AppInstall />
      {sections.map((section) => (
        <ExpansionPanel key={section.title} defaultExpanded={section.defaultExpanded}>
          <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
            <span className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary-dark">{section.icon}</span>
            <span className="text-[15px] font-semibold">{section.title}</span>
          </ExpansionPanelSummary>
          <ExpansionPanelDetails className="flex flex-col">{section.content}</ExpansionPanelDetails>
        </ExpansionPanel>
      ))}
    </>
  );
}

export const SettingScreen = connect((state: AppState) => ({
  user: state.auth.user,
}))(Setting);

export function SettingsPage(props: HTMLProps<HTMLDivElement>) {
  const [updating, setUpdating] = useState(false);
  async function handleUpdate() {
    if (updating) {
      return;
    }
    setUpdating(true);
    const r = await navigator.serviceWorker.getRegistration();
    await r?.update();
    location.reload();
  }
  return (
    <div {...props}>
      <div className="mx-auto w-full max-w-2xl px-4 py-6 md:py-10">
        <header className="mb-6 hidden md:block">
          <h1 className="m-0 text-2xl font-bold tracking-tight text-ink">Settings</h1>
          <p className="m-0 mt-1 text-sm text-muted">Manage your profile, privacy and devices.</p>
        </header>
        <SettingScreen />
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center">
          <p className="m-0 text-sm text-muted">
            Something not right?{" "}
            <a href="https://github.com/yacslive/yacs/issues" target="yacs-issues" className="font-semibold text-primary">
              Report an issue
            </a>
          </p>
          <Button loading={updating} color="primary" variant="outlined" onClick={handleUpdate}>
            Update app
          </Button>
        </div>
      </div>
    </div>
  );
}
