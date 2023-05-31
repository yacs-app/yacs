import React, { useState } from "react";
import { Dialog, ButtonBase, CircularProgress as Progress, Fab } from "ui";
import {
    Public as TravelExplore,
    PersonAdd as UsernameIcon,
    Add as AddIcon,
    Chat as ChatIcon,
    GroupAdd as GroupIcon,
    InsertInvitation as InvitationIcon,
} from "ui/icons";
import styled from "styled-components";
import { AddGroup } from "./groups";
import { AcceptCode } from "./accept-code";
import { Connect } from "./Connect";
import WhatsAppIcon from "../assets/whatsapp.svg";
import classnames from "classnames";
import WhatsApp from "./whatsapp";
import { DiscoverPermission } from "../../discover/components/permission";
import { useHistory } from "react-router-dom";
import { useProfile } from "../../profile/profile.hooks";
import { useScreen } from "hooks/lib/screen";

function getPlatform() {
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

const isPortableDevice = getPlatform();

const Container = styled.div`
    position: absolute;
    bottom: 30px;
    right: 30px;
    .launcher-btn {
        transition: transform 0.3s ease-out;
    }
    &.open {
        .launcher-btn {
            transform: rotate(45deg);
        }
        .launcher-options {
            transform: scaleY(1);
            button {
                margin: 2px 0;
            }
        }
    }
`;

const Action = styled.div`
    position: absolute;
    bottom: 60px;
    right: 0;
    display: flex;
    flex-direction: column;
    text-align: right;
    white-space: nowrap;
    align-items: flex-end;
    transition: transform 0.15s ease-out;
    transform: scaleY(0);
    transform-origin: bottom;
    button {
        transition: margin 0.15s ease-out;
        margin: -12px 0;
        padding: 6px 10px;
        background: rgb(96, 125, 139);
        border-radius: 12px;
        color: #fff;
        box-shadow: 1px 1px 3px rgba(0, 0, 0, 0.3);
    }
`;

interface IProps {
    onNewChat(): any;
}

const styles = {
    icon: { height: 14, fill: "#fff" },
};

export default function Launcher(props: IProps) {
    const [profile] = useProfile();
    const [loading, setLoader] = useState(false);
    const [actionOpen, setActionOpen] = useState(false);
    const [addGroup, setAddGroup] = useState(false);
    const [username, setUsername] = useState(false);
    const [invitation, setInvitation] = useState(false);
    const [whatsApp, setWhatsApp] = useState(false);
    const [discoverPermission, setDiscoverPermission] = useState(false);
    const router = useHistory();
    const isPhone = useScreen("mobile");
    const handleAdd = async () => {
        setLoader(true);
        await props.onNewChat();
        setLoader(false);
        setActionOpen(false);
    };

    const handleDiscover = () => {
        if (profile.discover?.enabled) {
            router.push("/discover");
        } else {
            setDiscoverPermission(true);
        }
    };
    return (
        <Container className={classnames({ open: actionOpen })}>
            <Action className="launcher-options">
                <ButtonBase disabled={loading} onClick={handleAdd}>
                    New chat&nbsp;
                    {!loading ? <ChatIcon style={styles.icon} /> : <Progress color="inherit" size={styles.icon.height} />}
                </ButtonBase>
                <ButtonBase onClick={() => setAddGroup(true)}>
                    New group <GroupIcon style={styles.icon} />
                </ButtonBase>
                <ButtonBase onClick={() => setInvitation(true)}>
                    Accept invitation <InvitationIcon style={styles.icon} />
                </ButtonBase>
                <ButtonBase onClick={() => setUsername(true)}>
                    Username <UsernameIcon style={styles.icon} />
                </ButtonBase>
                <ButtonBase onClick={handleDiscover}>
                    Find near you <TravelExplore style={styles.icon} />
                </ButtonBase>

                {isPhone && (
                    <ButtonBase onClick={() => setWhatsApp(true)}>
                        WhatsApp &nbsp;
                        <WhatsAppIcon style={{ ...styles.icon, marginRight: 3 }} />
                    </ButtonBase>
                )}
            </Action>
            <Fab color="primary" className="launcher-btn" aria-label="add" onClick={() => setActionOpen(!actionOpen)}>
                <AddIcon />
            </Fab>
            <Dialog title="Let's get the party started" fullWidth open={addGroup} onClose={() => setAddGroup(false)}>
                <AddGroup
                    onClose={() => {
                        setActionOpen(false);
                        setAddGroup(false);
                    }}
                />
            </Dialog>
            <Dialog title="Seems like people liked your vibe!" fullWidth open={invitation} onClose={() => setInvitation(false)}>
                <AcceptCode
                    onClose={() => {
                        setActionOpen(false);
                        setInvitation(false);
                    }}
                />
            </Dialog>
            <Dialog title="Oh! you have friends?" fullWidth open={username} onClose={() => setUsername(false)}>
                <Connect
                    onClose={() => {
                        setActionOpen(false);
                        setUsername(false);
                    }}
                />
            </Dialog>
            <WhatsApp
                open={whatsApp}
                onClose={() => {
                    setActionOpen(false);
                    setWhatsApp(false);
                }}
            />
            <DiscoverPermission
                open={discoverPermission}
                onClose={() => {
                    setActionOpen(false);
                    setDiscoverPermission(false);
                }}
            />
        </Container>
    );
}
