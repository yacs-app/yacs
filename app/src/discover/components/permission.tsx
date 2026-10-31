import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { allowDiscoverable, getLocation, hasPermission } from "../api";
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
  const [locationPermission, setLocationPermission] = useState(false);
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
  useEffect(() => {
    hasPermission().then(setLocationPermission);
  }, []);

  function handleSubmit() {
    setError(undefined);
    if (!locationPermission) {
      setError("Please allow location");
      return;
    }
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
        <Switch checked={locationPermission} onChange={(e) => setLocationPermission(e.target.checked)} id="location-permission" />
      </div>
      <small className="block py-4 text-muted">Don&apos;t worry! you can disable anytime in profile setting.</small>
      {error && <Alert severity="error">{error}</Alert>}
    </Dialog>
  );
}
