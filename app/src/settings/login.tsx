import { useState } from "react";
import { useRef, useEffect } from "react";
import { scriptLoader } from "../helpers/script-loader";
import { getClientConfig } from "../client-config";
import { LinearProgress } from "src/components/ui";
import { Alert } from "src/components/ui";
import { signInWithGoogleUser } from "../auth/auth-service";
type CredentialResponse = google.accounts.id.CredentialResponse;

function useGoogleScript(callback: (res: CredentialResponse) => void) {
  const [isLoaded, setLoaded] = useState(false);
  useEffect(() => {
    Promise.all([getClientConfig(), scriptLoader("https://accounts.google.com/gsi/client")]).then(([{ googleClientId }]) => {
      google.accounts.id.initialize({ client_id: googleClientId, callback });
      setLoaded(true);
    });
  }, []);
  return isLoaded;
}

export function Login() {
  const [isSigning, setSigning] = useState(false);
  const [error, setError] = useState("");
  const btnContainer = useRef<HTMLDivElement>(null);
  const isLoaded = useGoogleScript(async (res) => {
    setError("");
    setSigning(true);
    try {
      await signInWithGoogleUser(res.credential);
      window.location.reload();
    } catch (err: any) {
      setError(err.message);
      setSigning(false);
    }
  });
  useEffect(() => {
    if (!isLoaded || typeof google === "undefined") {
      return;
    }
    google.accounts.id.renderButton(btnContainer.current!, { type: "standard", shape: "pill" });
  }, [isLoaded]);

  if (!isLoaded) {
    return null;
  }
  return (
    <div>
      <div style={{ paddingTop: "1rem" }}>
        Just click the <strong>sign in</strong> button, we wouldn&apos;t ask you to fill any nasty forms.
        <br />
        Sounds cool? let&apos;s do it.
      </div>
      <div style={{ padding: "1rem 0" }} ref={btnContainer} />
      {isSigning && <LinearProgress variant="indeterminate" />}
      {error && <Alert severity="error">{error}</Alert>}
    </div>
  );
}
