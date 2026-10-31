import { useEffect, useState } from "react";
import { allowDiscoverable, getLocation, hasPermission } from "../discover.api";
import { useProfile } from "../../profile/profile.hooks";
import { useNavigate } from "react-router";
import { Dialog, Alert, Button, FormLabel, Switch } from "src/components/ui";
interface IProps {
  onClose(): void;
  open: boolean;
}
export function DiscoverPermission(props: IProps) {
  const [isLoading, setLoading] = useState(false);
  const [profile, updateProfile] = useProfile();
  const [locationPermission, setLocationPermission] = useState(false);
  const [isDiscoverable, setDiscoverable] = useState(() => profile.discover.enabled);
  const [error, setError] = useState<string>();
  const router = useNavigate();
  useEffect(() => {
    hasPermission().then(setLocationPermission);
  }, []);

  async function handleSubmit() {
    setError(undefined);
    if (!locationPermission) {
      setError("Please allow location");
      return;
    }
    if (!isDiscoverable) {
      setError("Please allow others to find you");
      return;
    }
    try {
      setLoading(true);
      const position = await getLocation();
      await allowDiscoverable(position.coords);
      updateProfile({ discover: { enabled: true, updatedAt: new Date() } });
      setLoading(false);
      props.onClose();
      router("/discover");
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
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
          <Button onClick={handleSubmit} color="primary" loading={isLoading}>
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
