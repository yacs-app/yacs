/* eslint-disable no-useless-escape */
import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { UPDATE_USER } from "../../src/auth/types";
import TextField from "@material-ui/core/TextField";
import Switch from "@material-ui/core/Switch";
import Button from "@material-ui/core/Button";
import CircularProgress from "@material-ui/core/CircularProgress";
import Alert from "@material-ui/lab/Alert";
import Axios from "axios";
import { Dispatch } from "../../src/store";
import SharableText from "../../libs/SharableText";
import { IProfile } from "../../src/profile/types";

interface IProps {
    user: IProfile;
}

export const filterUsername = (name: string) => {
    if (!name) {
        return "";
    }
    return name.toLowerCase().replace(/[^a-z0-9\-\_\$\.]+/, "-");
};

export default function PublicProfile(props: IProps) {
    const [username, setUsername] = useState(props.user.username);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");
    const [isSending, setSending] = useState(false);
    const [isPublic, setPublic] = useState(props.user.isPublic ?? false);
    const [isSwitching, setSwitching] = useState(false);
    const dispatch = useDispatch<Dispatch>();

    const handleSubmit = async (e: any) => {
        e.preventDefault();
        if (!username) {
            return;
        }
        setSending(true);
        try {
            await Axios.put(`/api/profile`, { username, isPublic });
            dispatch({
                type: UPDATE_USER,
                payload: { username, isPublic }
            });
            setSuccess("Profile has been updated");
            setError("");
        } catch (err: any) {
            setError(err.response?.data ?? err.message);
            setSuccess("");
        }
        setSending(false);
    };

    const handleSwitch = async () => {
        if (props.user.username) {
            setSwitching(true);
            try {
                await Axios.put(`/api/profile`, { isPublic: !isPublic });
                setSuccess(`Public profile has been ${!isPublic ? "activated" : "deactivated"}.`);
                dispatch({
                    type: UPDATE_USER,
                    payload: { isPublic: !isPublic }
                });
            } catch (err: any) {
                setError(err.response?.data ?? err.message);
            }
            setSwitching(false);
        }
        setPublic(!isPublic);
    };

    return (
        <form onSubmit={handleSubmit}>
            <div className="row middle space-between">
                <span>Allow anyone to connect to you by your username.</span>
                <span className="row middle" style={{ flexShrink: 0 }}>
                    {isSwitching && <CircularProgress color="secondary" size={16} thickness={4} />}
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
                            marginTop: 2
                        }}
                    >
                        Allowed chars
                        <strong>- _ $ .</strong>
                    </div>
                    <br />
                    <div style={{ textAlign: "right" }}>
                        <Button type="submit" disabled={!username} color="primary">
                            Save
                            {isSending && <CircularProgress size={14} thickness={4} />}
                        </Button>
                    </div>
                    {props.user.username && (
                        <SharableText
                            className="mt-5"
                            title="Profile"
                            text="Let's connect"
                            onCopy={() => setSuccess("Link has been copied")}
                            url={`${location.origin}/connect/${props.user.username}`}
                        />
                    )}
                </div>
            )}
            {success && (
                <Alert className="mt-5" onClose={() => setSuccess("")}>
                    {success}
                </Alert>
            )}
            {error && (
                <Alert severity="error" onClose={() => setError("")}>
                    {error}
                </Alert>
            )}
        </form>
    );
}
