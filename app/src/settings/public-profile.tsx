import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useDispatch } from "src/store/hooks";
import { UPDATE_USER } from "../auth/types";
import { Alert, TextField, CircularProgress, Button, Switch } from "src/components/ui";
import axios from "axios";
import { SharableText } from "../helpers/sharable-text";
import type { IProfile } from "../profile/types";
import { errorMessage } from "src/helpers/request";

interface IProps {
  user: IProfile;
}

export function filterUsername(name: string) {
  if (!name) {
    return "";
  }
  return name.toLowerCase().replace(/[^a-z0-9\-\_\$\.]+/, "-");
}

interface ProfileUpdate {
  username?: string;
  isPublic: boolean;
}

function useUpdateProfile() {
  const dispatch = useDispatch();
  return useMutation({
    mutationFn: (payload: ProfileUpdate) => axios.put(`/api/profile`, payload),
    onSuccess: (_, payload) => {
      dispatch({ type: UPDATE_USER, payload });
    },
  });
}

export function PublicProfile(props: IProps) {
  const [username, setUsername] = useState(props.user.username);
  const [success, setSuccess] = useState("");
  const [isPublic, setPublic] = useState(props.user.isPublic ?? false);
  const save = useUpdateProfile();
  const toggle = useUpdateProfile();
  const error = save.error ?? toggle.error;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!username) {
      return;
    }
    setSuccess("");
    save.mutate({ username, isPublic }, { onSuccess: () => setSuccess("Profile has been updated") });
  }

  function handleSwitch() {
    if (props.user.username) {
      toggle.mutate(
        { isPublic: !isPublic },
        { onSuccess: () => setSuccess(`Public profile has been ${!isPublic ? "activated" : "deactivated"}.`) },
      );
    }
    setPublic(!isPublic);
  }

  function dismissError() {
    save.reset();
    toggle.reset();
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-center justify-between">
        <span>Allow anyone to connect to you by your username.</span>
        <span className="flex items-center" style={{ flexShrink: 0 }}>
          {toggle.isPending && <CircularProgress color="secondary" size={16} thickness={4} />}
          <Switch checked={isPublic} onChange={handleSwitch} />
        </span>
      </div>
      {isPublic && (
        <div>
          <TextField
            value={username}
            onChange={(e) => setUsername(filterUsername(e.target.value))}
            style={{ width: "100%" }}
            label="Enter your username"
            placeholder="Username"
          />
          <div
            style={{
              fontSize: "0.9em",
              color: "#666",
              marginTop: 2,
            }}
          >
            Allowed chars
            <strong>- _ $ .</strong>
          </div>
          <br />
          <div style={{ textAlign: "right" }}>
            <Button type="submit" disabled={!username} color="primary">
              Save
              {save.isPending && <CircularProgress size={14} thickness={4} />}
            </Button>
          </div>
          {props.user.username && (
            <SharableText
              className="mt-1"
              title="Profile"
              text="Let's connect"
              onCopy={() => setSuccess("Link has been copied")}
              url={`${location.origin}/@/${props.user.username}`}
            />
          )}
        </div>
      )}
      {success && (
        <Alert className="mt-1" onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}
      {error && (
        <Alert severity="error" onClose={dismissError}>
          {errorMessage(error)}
        </Alert>
      )}
    </form>
  );
}
