import React, { useState, useMemo } from "react";
import Axios from "axios";
import { Alert, Divider, AlertTitle, Button, CircularProgress as Progress } from "ui";
import * as authentication from "../../src/auth/authentication";
import { IProfile } from "../../src/profile/types";
import { Login } from "../../src/setting/components/login";

interface IProps {
    user: IProfile;
}

const Credential = (props: IProps) => {
    const isSupported = useMemo(() => authentication.isSupported(), []);
    const [isLoading, setLoading] = useState(false);

    const handleLogout = async () => {
        if (!confirm("You will be automatically signed as guest user. sure to continue?")) {
            return;
        }
        setLoading(true);
        await authentication.guest();
        location.reload();
    };

    if (!isSupported) {
        return (
            <Alert severity="error">
                <AlertTitle>Authentication is not supported</AlertTitle>
                This browser doesn&apos;t support authentication, you google chrome instead. <br />
                You are signed in as a guest user, your account will be deleted automatically after 30 days of inactive.
            </Alert>
        );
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
};

export default function Account(props: IProps) {
    const [isPending, setPending] = useState(false);
    const handleDelete = useMemo(
        () => async () => {
            try {
                if (!confirm("Are you sure to delete?")) {
                    return;
                }
                setPending(true);
                await Axios.delete("/api/account");
                setPending(false);
                alert("Account has been deleted successfully along with all messages and conversations");
                window.close();
            } catch (err: any) {
                setPending(false);
                alert(err.response?.data ?? err.message);
            }
        },
        []
    );
    return (
        <div>
            <Credential user={props.user} />
            <br />
            <Divider />
            <div className="row space-between middle" style={{ marginTop: 10 }}>
                <span>You can delete your account along with conversations.</span>
                &nbsp;&nbsp;
                <Button loading={isPending} variant="contained" color="secondary" onClick={handleDelete}>
                    Delete
                </Button>
            </div>
        </div>
    );
}
