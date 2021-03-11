import React, { useState } from "react";
import Button from "@material-ui/core/Button";
import Switch from "@material-ui/core/Switch";
import { IDevice, IUser } from "../../store/user/types";
import { useSelector, useDispatch } from "react-redux";
import styled from "styled-components";
import * as authAction from "../../store/auth/action";
import Alert from "@material-ui/lab/Alert";
import AlertTitle from "@material-ui/lab/AlertTitle";
import Progress from "@material-ui/core/CircularProgress";
import * as serviceWorker from "../../service-worker-register";
import imgAllowHint from "../../assets/allow-notification-hint.png";
import { Types, UPDATE_USER } from "../../store/auth/types";
import type { AppState, Dispatch } from "../../store";

const Row = styled.div`
    display: flex;
    justify-content: space-between;
    border-bottom: 1px solid #ccc;
    padding: 15px 0;
    small {
        color: #666;
    }
`;

const getDefaultPermission = (): NotificationPermission => {
    if (typeof Notification === "undefined") {
        return "denied";
    }
    return Notification.permission;
};

interface IProps {
    user: IUser;
}

const Notifications = ({ user }: IProps) => {
    const dispatch = useDispatch<Dispatch>();
    const [permission, setPermission] = useState(getDefaultPermission());
    const [isEnabling, setIsEnable] = useState(false);

    if (!user) {
        return null;
    }
    const device = useSelector<AppState, IDevice>((state) => state.auth.device!);

    if (typeof Notification === "undefined") {
        return <Alert severity="error">Notification is not supported in your browser.</Alert>;
    }

    const handleReload = () => {
        location.reload(true);
    };
    const handleRequestPermission = async () => {
        if (isEnabling) {
            return;
        }
        const p = await Notification.requestPermission();
        if (p === "granted") {
            setIsEnable(true);
            const notificationSetting = await serviceWorker.subscribe(false);
            if (notificationSetting) {
                dispatch({
                    type: UPDATE_USER,
                    payload: { notificationSetting }
                });
                dispatch({ type: Types.updateDevice, payload: { notification: true } });
            }
        }
        setPermission(p);
    };

    if (permission === "default") {
        return (
            <div>
                <Alert
                    severity="info"
                    action={
                        <Button color="inherit" onClick={handleRequestPermission}>
                            ENABLE
                            {isEnabling && <Progress size={14} />}
                        </Button>
                    }
                >
                    Notification is not enabled, enable now
                </Alert>
                <blockquote>
                    Don't worry, you will get only notification what you need and can be disabled anytime.
                </blockquote>
            </div>
        );
    }

    if (permission === "denied") {
        return (
            <div>
                <h4>Allow notification</h4>
                <Alert severity="error">
                    Notification permission is denied, you need allow in your browser setting
                </Alert>
                <br />
                <div>
                    <b>How to allow: </b>
                </div>
                <img src={imgAllowHint} alt="Allow notification hint" />
            </div>
        );
    }
    const nSetting = user?.notificationSetting;
    if (!device?.notification) {
        return (
            <Alert
                severity="warning"
                action={
                    <Button onClick={handleReload} color="inherit">
                        Reload
                    </Button>
                }
            >
                <AlertTitle>Something wrong.</AlertTitle>
                It seems you have not been subscribed to notifications service, try to
            </Alert>
        );
    }

    const handleUpdate = async (setting: any) => {
        dispatch(
            authAction.updateNotificationSetting(setting, {
                ...nSetting,
                ...setting
            }) as any
        );
    };
    return (
        <div>
            <Row>
                <div>
                    <strong>Message</strong>
                    <div>
                        <small>When new message received</small>
                    </div>
                </div>
                <Switch checked={nSetting?.message} onChange={() => handleUpdate({ message: !nSetting?.message })} />
            </Row>
            <Row>
                <div>
                    <strong>Accept</strong>
                    <div>
                        <small>When your conversation request has been accepted</small>
                    </div>
                </div>
                <Switch checked={nSetting?.accept} onChange={() => handleUpdate({ accept: !nSetting?.accept })} />
            </Row>
            <Row>
                <div>
                    <strong>Online</strong>
                    <div>
                        <small>When connection is online</small>
                    </div>
                </div>
                <Switch checked={nSetting?.online} onChange={() => handleUpdate({ online: !nSetting?.online })} />
            </Row>
        </div>
    );
};

export default Notifications;
