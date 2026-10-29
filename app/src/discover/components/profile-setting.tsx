import { useState } from "react";
import type { IProfile } from "../../profile/types";
import { Button, Alert, Switch, FormLabel } from "src/components/ui";
import { useProfile } from "../../profile/profile.hooks";
import { allowDiscoverable, disallowDiscoverable, getLocation } from "../discover.api";

interface IProfileProps {
  user: IProfile;
}
export function DiscoverProfileSetting(props: IProfileProps) {
  const [loading, setLoading] = useState(false);
  const [isAllowed, setAllowed] = useState(() => props.user.discover.enabled);
  const [, updateProfile] = useProfile();
  const [error, setError] = useState<string>();
  async function handleSave() {
    setLoading(true);
    setError(undefined);
    try {
      if (isAllowed) {
        const position = await getLocation();
        await allowDiscoverable(position.coords);
      } else {
        await disallowDiscoverable();
      }
      updateProfile({ discover: { enabled: isAllowed, updatedAt: new Date() } });
    } catch (err: any) {
      setError(err.message);
    }

    setLoading(false);
  }

  return (
    <div className="text-right">
      <div className="flex items-center justify-between">
        <FormLabel htmlFor="discoverable-switch">Allow others to find you</FormLabel>
        <Switch checked={isAllowed} onChange={(e) => setAllowed(e.target.checked)} id="discoverable-switch" />
      </div>
      {error && <Alert severity="error">{error}</Alert>}
      <Button loading={loading} color="primary" onClick={handleSave}>
        Save
      </Button>
    </div>
  );
}
