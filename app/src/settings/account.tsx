import { useState, useMemo } from "react";
import axios from "axios";
import { errorMessage } from "src/helpers/request";
import { Alert, Divider, AlertTitle, Button, CircularProgress as Progress } from "src/components/ui";
import * as authentication from "../auth/service";
import type { IProfile } from "../profile/types";
import { Login } from "./login";

interface IProps {
  user: IProfile;
}

function Credential(props: IProps) {
  const [isLoading, setLoading] = useState(false);

  async function handleLogout() {
    if (!confirm("You will be automatically signed as guest user. sure to continue?")) {
      return;
    }
    setLoading(true);
    await authentication.guest();
    location.reload();
  }

  if (!props.user.isGuest) {
    return (
      <div>
        <Alert
          severity="success"
          action={
            <Button disabled={isLoading} onClick={handleLogout} color="inherit" size="small">
              Logout {isLoading && <Progress color="inherit" size={14} />}
            </Button>
          }
        >
          You are signed in as <strong>{props.user.email}</strong>
        </Alert>
      </div>
    );
  }
  return (
    <div>
      <Alert severity="warning">
        <AlertTitle>Guest User.</AlertTitle>
        your account will be deleted automatically after 30 days of inactive.
      </Alert>
      <Login />
    </div>
  );
}

export function Account(props: IProps) {
  const [isPending, setPending] = useState(false);
  const handleDelete = useMemo(
    () => async () => {
      try {
        if (!confirm("Are you sure to delete?")) {
          return;
        }
        setPending(true);
        await axios.delete("/api/account");
        setPending(false);
        alert("Account has been deleted successfully along with all messages and conversations");
        window.close();
      } catch (err) {
        setPending(false);
        alert(errorMessage(err));
      }
    },
    [],
  );
  return (
    <div>
      <Credential user={props.user} />
      <br />
      <Divider />
      <div className="flex justify-between items-center" style={{ marginTop: 10 }}>
        <span>You can delete your account along with conversations.</span>
        &nbsp;&nbsp;
        <Button loading={isPending} variant="contained" color="secondary" onClick={handleDelete}>
          Delete
        </Button>
      </div>
    </div>
  );
}
