import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { IProfile } from "../../profile/types";
import { Button, Alert, Switch, FormLabel } from "src/components/ui";
import { useProfile } from "../../profile/hooks";
import { allowDiscoverable, disallowDiscoverable, getLocation } from "../api";
import { errorMessage } from "src/helpers/request";

interface IProfileProps {
  user: IProfile;
}
export function DiscoverProfileSetting(props: IProfileProps) {
  const [isAllowed, setAllowed] = useState(() => props.user.discover.enabled);
  const [, updateProfile] = useProfile();
  const save = useMutation({
    mutationFn: async (enabled: boolean) => {
      if (enabled) {
        const position = await getLocation();
        await allowDiscoverable(position.coords);
      } else {
        await disallowDiscoverable();
      }
    },
    onSuccess: (_, enabled) => {
      updateProfile({ discover: { enabled, updatedAt: new Date() } });
    },
  });

  return (
    <div className="text-right">
      <div className="flex items-center justify-between">
        <FormLabel htmlFor="discoverable-switch">Allow others to find you</FormLabel>
        <Switch checked={isAllowed} onChange={(e) => setAllowed(e.target.checked)} id="discoverable-switch" />
      </div>
      {save.error && <Alert severity="error">{errorMessage(save.error)}</Alert>}
      <Button loading={save.isPending} color="primary" onClick={() => save.mutate(isAllowed)}>
        Save
      </Button>
    </div>
  );
}
