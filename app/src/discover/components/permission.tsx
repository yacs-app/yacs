import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { allowDiscoverable, getLocation, getLocationPermission, locationDeniedMessage } from "../api";
import { useLocationPermission } from "../hooks";
import { useProfile } from "../../profile/hooks";
import { useNavigate } from "react-router";
import { Dialog, Alert, Button, FormLabel, Switch } from "src/components/ui";
import { useError } from "src/hooks";
interface IProps {
  onClose(): void;
  open: boolean;
}
export function DiscoverPermission(props: IProps) {
  const [profile, updateProfile] = useProfile();
  const [locationPermission, setLocationPermission] = useLocationPermission();
  const [isDiscoverable, setDiscoverable] = useState(() => profile.discover.enabled);
  const [error, setError] = useError();
  const navigate = useNavigate();
  const allow = useMutation({
    mutationFn: async () => {
      const position = await getLocation();
      await allowDiscoverable(position.coords);
    },
    onSuccess: () => {
      updateProfile({ discover: { enabled: true, updatedAt: new Date() } });
      props.onClose();
      navigate("/discover");
    },
    onError: setError,
  });
  const request = useMutation({
    mutationFn: getLocation,
    onSuccess: () => setLocationPermission("granted"),
    onError: (err) => {
      setError(err);
      getLocationPermission().then(setLocationPermission);
    },
  });
  function handleSubmit() {
    setError(undefined);
    if (!isDiscoverable) {
      setError("Please allow others to find you");
      return;
    }
    allow.mutate();
  }
  return (
    <Dialog
      title="Accept permission"
      open={props.open}
      onClose={() => {}}
      actions={
        <>
          <Button onClick={props.onClose} color="secondary">
            Cancel
          </Button>
          <Button onClick={handleSubmit} color="primary" loading={allow.isPending}>
            Save
          </Button>
        </>
      }
    >
      <div className="flex items-center justify-between">
        <FormLabel htmlFor="discover-permission">Allow others to find you</FormLabel>
        <Switch checked={isDiscoverable} onChange={(e) => setDiscoverable(e.target.checked)} id="discover-permission" />
      </div>
      <div className="flex items-center justify-between">
        <FormLabel htmlFor="location-permission">Allow location permission</FormLabel>
        <Switch
          checked={locationPermission === "granted"}
          disabled={locationPermission !== "prompt" || request.isPending}
          onChange={() => {
            setError(undefined);
            request.mutate();
          }}
          id="location-permission"
        />
      </div>
      <small className="block py-4 text-muted">Don&apos;t worry! you can disable anytime in profile setting.</small>
      {locationPermission === "denied" && !error && <Alert severity="warning">{locationDeniedMessage()}</Alert>}
      {error && <Alert severity="error">{error}</Alert>}
    </Dialog>
  );
}
