import React, { useState } from "react";
import { useRef, useEffect } from "react";
import scriptLoader from "../../../libs/script-loader";
import { google as config } from "../../config";
import { LinearProgress } from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { signInWithGoogleUser } from "../../auth/authentication";

type CredentialResponse = google.accounts.id.CredentialResponse;

function useScript(callback: (res: CredentialResponse) => void) {
    const [isLoaded, setLoaded] = useState(false);
    function initialize() {
        google.accounts.id.initialize({
            client_id: config.clientId,
            callback,
        });
    }
    useEffect(() => {
        scriptLoader("https://accounts.google.com/gsi/client").then(() => {
            initialize();
            setLoaded(true);
        });
    }, []);
    return isLoaded;
}

export function Login() {
    const [isSigning, setSigning] = useState(false);
    const [error, setError] = useState("");
    const isLoaded = useScript(async (res) => {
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
    const btnContainer = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!isLoaded) {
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
