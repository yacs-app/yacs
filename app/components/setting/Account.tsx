import React, { useState, useMemo, useEffect } from "react";
import Axios from "axios";
import Button from "@material-ui/core/Button";
import Progress from "@material-ui/core/CircularProgress";
import Alert from "@material-ui/lab/Alert";
import AlertTitle from "@material-ui/lab/AlertTitle";
import Switch from "@material-ui/core/Switch";
import * as authentication from "../../authentication";
import { IUser } from "../../store/user/types";
import Divider from "@material-ui/core/Divider";

interface IProps {
    user: IUser;
}

const Credential = (props: IProps) => {
    const isSuppoted = useMemo(() => authentication.isSupported(), []);
    const [isAuthenticated, setAuthenticated] = useState(
        props.user.authenticated && props.user.email
    );
    const [isLoading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleLogin = async () => {
        setLoading(true);
        setError("");
        try {
            await authentication.signin(props.user);
            location.reload();
        } catch (err) {
            setLoading(false);
            setError(err.response?.data ?? err.message);
        }
    };

    const handleLogout = async () => {
        if (
            !confirm(
                "You will be automatically signed as guest user. sure to continue?"
            )
        ) {
            return;
        }
        setLoading(true);
        await authentication.guest();
        location.reload();
    };

    if (!isSuppoted) {
        return (
            <Alert severity="error">
                <AlertTitle>Authentication is not supported</AlertTitle>
                This browser doesn't support authentication, you google chrome
                instead. <br />
                You are signed in as a guest user, your account will be deleted
                automatically after 7 days of inactive.
            </Alert>
        );
    }
    if (isAuthenticated) {
        return (
            <div>
                <Alert
                    severity="success"
                    action={
                        <Button
                            disabled={isLoading}
                            onClick={handleLogout}
                            color="inherit"
                            size="small"
                        >
                            Logout{" "}
                            {isLoading && (
                                <Progress color="inherit" size={14} />
                            )}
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
                your account will be deleted automatically after 30 days of
                inactive.
            </Alert>
            <p></p>
            <div className="row space-between">
                <div style={{ paddingRight: 10 }}>
                    Just click the <strong>sign in</strong> button, we wouldn't
                    ask you to fill any nasty forms.
                    <br />
                    Sounds cool? let's do it.
                </div>
                <Button
                    style={{ flexShrink: 0, marginBottom: 20 }}
                    onClick={handleLogin}
                    variant="contained"
                    disabled={isLoading}
                    size="small"
                >
                    Sign in{" "}
                    {isLoading && <Progress color="inherit" size={14} />}
                </Button>
            </div>
            {error && <Alert severity="error">{error}</Alert>}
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
                alert(
                    "Account has been deleted successfully along with all messages and conversations"
                );
                window.close();
            } catch (err) {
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
                <span>
                    You can delete your account along with conversations.
                </span>
                &nbsp;&nbsp;
                <Button
                    variant="contained"
                    color="secondary"
                    onClick={handleDelete}
                >
                    Delete
                    {isPending && (
                        <Progress
                            style={{ marginLeft: 10, color: "#fff" }}
                            size={14}
                            thickness={4}
                        />
                    )}
                </Button>
            </div>
        </div>
    );
}
