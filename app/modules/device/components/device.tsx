import React, { useEffect, useState } from "react";
import {
    createDevice, fetchDevices, IDevice, removeDevice
} from "../device.api";
import styled from "styled-components";
import { useAsync } from "react-use";
import Loading from "../../../components/Loading";
import { useAsyncPost } from "../../../hooks/async";
import {
    CircularProgress,
    IconButton,
    List,
    ListItem,
    ListItemSecondaryAction,
    ListItemText,
    Typography
} from "@material-ui/core";
import { Close } from "@material-ui/icons";
import { Alert } from "@material-ui/lab";
import { useDevice, useProfile } from "../../profile/profile.hooks";
import { Button } from "../../../components/ui/button";
import SharableText from "../../../libs/SharableText";

export function Devices() {
    const [devices, setDevices] = useState<IDevice[]>([]);
    const device = useAsync(fetchDevices);
    useEffect(() => {
        if (device.value) {
            setDevices(device.value!);
        }
    }, [device.value]);
    const handleRemove = (d: IDevice) => {
        setDevices((x) => x.filter((y) => y._id !== d._id));
    };
    const [dev] = useDevice();
    const create = useAsyncPost(createDevice, (err, data) => {
        if (data) {
            setDevices((x) => [...x, data.device]);
        }
    });
    if (device.loading) {
        return <Loading />;
    }
    return (
        <List>
            {devices.map((d) => (
                <Device onRemove={handleRemove} key={d._id} device={d} active={d._id === dev._id} />
            ))}
            {create.value && (
                <div>
                    <SharableText
                        text="Let's login"
                        title="Login token"
                        onCopy={() => alert("Text copied")}
                        url={`${location.origin}/api/login/${create.value.token}`}
                    />
                    <div style={{ padding: "0.25rem", color: "#666", fontSize: "0.85em" }}>Will be valid for 2 hours.</div>
                </div>
            )}
            <Button color="primary" onClick={() => create()} loading={create.loading}>
                Create
            </Button>
        </List>
    );
}

interface IDeviceProps {
    device: IDevice;
    active: boolean;
    onRemove(device: IDevice): void;
}
function Device({ device, active, onRemove }: IDeviceProps) {
    const remove = useAsyncPost(removeDevice);
    const handleRemove = async () => {
        if (confirm(`Logout from ${device.name}`)) {
            await remove(device._id);
            onRemove(device);
        }
    };
    return (
        <ListItem>
            <ListItemText>
                <div>{device.name ?? "No name"}</div>
                <div>
                    {device.ip ? (
                        <small>{device.ip}</small>
                    ) : (
                        <Typography variant="body2" color="error">
                            pending
                        </Typography>
                    )}
                </div>
            </ListItemText>
            {!active && (
                <ListItemSecondaryAction>
                    <IconButton onClick={handleRemove}>{remove.loading ? <CircularProgress size={14} /> : <Close />}</IconButton>
                </ListItemSecondaryAction>
            )}
            {remove.error && <Alert severity="error">{remove.error}</Alert>}
        </ListItem>
    );
}
