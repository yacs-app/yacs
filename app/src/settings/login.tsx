import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { scriptLoader } from "../helpers/script-loader";
import { getClientConfig } from "../client-config";
import { once } from "../helpers/once";
import { Alert, LinearProgress } from "src/components/ui";
import { signInWithGoogleUser } from "../auth/service";
import { errorMessage } from "src/helpers/request";
import { useError } from "src/hooks";
type CredentialResponse = google.accounts.id.CredentialResponse;
type CredentialHandler = (res: CredentialResponse) => void;

const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client";

let onCredential: CredentialHandler | undefined;

const initializeGoogle = once.cached(async () => {
  const { googleClientId } = await getClientConfig();
  if (!googleClientId) {
    return false;
  }
  await scriptLoader(GOOGLE_SCRIPT);
  google.accounts.id.initialize({ client_id: googleClientId, callback: (res) => onCredential?.(res) });
  return true;
});

function useGoogleLogin(callback: CredentialHandler) {
  useEffect(() => {
    onCredential = callback;
    return () => {
      if (onCredential === callback) {
        onCredential = undefined;
      }
    };
  }, [callback]);
  return useQuery({ queryKey: ["google-login"], queryFn: initializeGoogle, staleTime: Infinity });
}

export function Login() {
  const [isSigning, setSigning] = useState(false);
  const [error, setError] = useError();
  const btnContainer = useRef<HTMLDivElement>(null);
  const login = useGoogleLogin(async (res) => {
    setError(undefined);
    setSigning(true);
    try {
      await signInWithGoogleUser(res.credential);
      window.location.reload();
    } catch (err) {
      setError(err);
      setSigning(false);
    }
  });
  const isEnabled = login.data === true;
  useEffect(() => {
    if (isEnabled && btnContainer.current) {
      google.accounts.id.renderButton(btnContainer.current, { type: "standard", shape: "pill" });
    }
  }, [isEnabled]);

  if (login.error) {
    return <Alert severity="error">{errorMessage(login.error)}</Alert>;
  }
  if (!isEnabled) {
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
