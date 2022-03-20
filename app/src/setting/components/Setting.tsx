/* eslint-disable react/require-default-props */
import React, { useState } from "react";
import { connect } from "react-redux";
import CircularProgress from "@material-ui/core/CircularProgress";
import Button from "@material-ui/core/Button";
import ExpansionPanel from "@material-ui/core/Accordion";
import ExpansionPanelSummary from "@material-ui/core/AccordionSummary";
import Typography from "@material-ui/core/Typography";
import ExpansionPanelDetails from "@material-ui/core/AccordionDetails";
import ExpandMoreIcon from "@material-ui/icons/ExpandMore";
import App from "../../layouts/App";
import AppInstall from "../../app/components/AppInstall";
import Notifications from "../../../components/setting/notifications";
import Profile from "../../../components/setting/Profile";
import Account from "../../../components/setting/Account";
import NotificationIcon from "@material-ui/icons/NotificationsActive";
import UserIcon from "@material-ui/icons/Person";
import AccountIcon from "@material-ui/icons/AccountCircle";
import PublicIcon from "@material-ui/icons/Public";
import PublicProfile from "../../../components/setting/PublicProfile";
import Loading from "../../../components/ui/Loading";
import type { AppState } from "../../store";
import { IProfile } from "../../profile/types";
import { DiscoverProfileSetting } from "../../discover/components/profile-setting";
import { Devices } from "../../device/components/device";
import DeviceIcon from "@material-ui/icons/DeviceHub";

interface IProps {
    user?: IProfile;
}

const Setting = (props: IProps) => {
    if (!props.user) {
        return <Loading />;
    }
    return (
        <>
            <AppInstall />
            <ExpansionPanel defaultExpanded>
                <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                    <UserIcon />
                    &nbsp;&nbsp;
                    <Typography>Profile</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails style={{ flexDirection: "column" }}>
                    <Profile user={props.user} />
                </ExpansionPanelDetails>
            </ExpansionPanel>
            <ExpansionPanel>
                <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                    <PublicIcon />
                    &nbsp;&nbsp;
                    <Typography>Public Profile</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails style={{ flexDirection: "column" }}>
                    <PublicProfile user={props.user} />
                </ExpansionPanelDetails>
            </ExpansionPanel>
            <ExpansionPanel>
                <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                    <PublicIcon />
                    &nbsp;&nbsp;
                    <Typography>Find near you</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails style={{ flexDirection: "column" }}>
                    <DiscoverProfileSetting user={props.user} />
                </ExpansionPanelDetails>
            </ExpansionPanel>
            <ExpansionPanel>
                <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                    <NotificationIcon />
                    &nbsp;&nbsp;
                    <Typography>Notifications</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails style={{ flexDirection: "column" }}>
                    <Notifications user={props.user} />
                </ExpansionPanelDetails>
            </ExpansionPanel>
            <ExpansionPanel>
                <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                    <DeviceIcon />
                    &nbsp;&nbsp;
                    <Typography>Devices</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails style={{ flexDirection: "column" }}>
                    <Devices />
                </ExpansionPanelDetails>
            </ExpansionPanel>
            <ExpansionPanel>
                <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                    <AccountIcon />
                    &nbsp;&nbsp;
                    <Typography>Account</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails style={{ flexDirection: "column" }}>
                    <Account user={props.user} />
                </ExpansionPanelDetails>
            </ExpansionPanel>
        </>
    );
};

export const SettingScreen = connect((state: AppState) => ({
    user: state.auth.user
}))(Setting);

export default function SettingsPage() {
    const [updating, setUpdating] = useState(false);
    const handleUpdate = async () => {
        if (updating) {
            return;
        }
        setUpdating(true);
        const r = await navigator.serviceWorker.getRegistration();
        await r?.update();
        location.reload();
    };
    return (
        <App title="Settings">
            <div
                style={{
                    flex: "1 1 auto",
                    overflow: "auto",
                    padding: "15px 0"
                }}
            >
                <SettingScreen />
                <br />
                <div style={{ padding: 15 }}>
                    No one is perfect, neither us. Please let us know what&nbsp;
                    <a href="https://github.com/yacslive/yacs/issues" target="yacs-issues">
                        issues
                    </a>
                    &nbsp; you have?.
                </div>
                <div style={{ textAlign: "right", padding: 15 }}>
                    <Button color="primary" variant="contained" onClick={handleUpdate}>
                        Update App &nbsp;
                        {updating && <CircularProgress color="inherit" size={14} />}
                    </Button>
                </div>
            </div>
        </App>
    );
}
