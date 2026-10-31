import { useEffect, useState } from "react";
import { createDevice, fetchDevices, type IDevice, removeDevice } from "../api";
import { useAsync } from "react-use";
import { Loading, Button } from "src/components/ui";
import { useMutation } from "@tanstack/react-query";
import { errorMessage } from "src/helpers/request";
import {
  CircularProgress,
  IconButton,
  List,
  ListItem,
  ListItemSecondaryAction,
  ListItemText,
  Typography,
  Alert,
} from "src/components/ui";
import { Close } from "src/components/icons";
import { useDevice } from "../../profile/hooks";
import { SharableText } from "../../helpers/sharable-text";

export function Devices() {
  const [devices, setDevices] = useState<IDevice[]>([]);
  const device = useAsync(fetchDevices);
  useEffect(() => {
    if (device.value) {
      setDevices(device.value!);
    }
  }, [device.value]);
  function handleRemove(d: IDevice) {
    setDevices((x) => x.filter((y) => y._id !== d._id));
  }
  const [dev] = useDevice();
  const create = useMutation({
    mutationFn: createDevice,
    onSuccess: (data) => {
      setDevices((x) => [...x, data.device]);
    },
  });
  if (device.loading) {
    return <Loading />;
  }
  return (
    <List>
      {devices.map((d) => (
        <Device onRemove={handleRemove} key={d._id} device={d} active={d._id === dev._id} />
      ))}
      {create.data && (
        <div>
          <SharableText
            text="Let's login"
            title="Login token"
            onCopy={() => alert("Text copied")}
            url={`${location.origin}/api/login/${create.data.token}`}
          />
          <div style={{ padding: "0.25rem", color: "#666", fontSize: "0.85em" }}>Will be valid for 2 hours.</div>
        </div>
      )}
      <Button color="primary" onClick={() => create.mutate()} loading={create.isPending}>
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
  const remove = useMutation({ mutationFn: removeDevice });
  function handleRemove() {
    if (confirm(`Logout from ${device.name}`)) {
      remove.mutate(device._id, { onSuccess: () => onRemove(device) });
    }
  }
  return (
    <ListItem>
      <ListItemText>
        <div>{device.name}</div>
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
          <IconButton onClick={handleRemove}>{remove.isPending ? <CircularProgress size={14} /> : <Close />}</IconButton>
        </ListItemSecondaryAction>
      )}
      {remove.error && <Alert severity="error">{errorMessage(remove.error)}</Alert>}
    </ListItem>
  );
}
