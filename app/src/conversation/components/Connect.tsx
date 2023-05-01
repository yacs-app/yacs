import React, { useState } from "react";
import { UPDATE, IConversation } from "../types";
import { useDispatch } from "react-redux";
import { Alert, TextField, Button, CircularProgress } from "ui";
import Axios from "axios";
import { useHistory } from "react-router-dom";
import { useConnect } from "../conversation.hooks";

interface IProps {
    onClose(): void;
}
export function Connect(props: IProps) {
    const [isConnecting, setConnecting] = useState(false);
    const [error, setError] = useState("");
    const [username, setUsername] = useState("");
    const history = useHistory();
    const [connectUser] = useConnect();
    const handleConnect = async (e: any) => {
        e.preventDefault();
        setConnecting(true);
        try {
            const conv = await connectUser(username);
            console.log({ conv });
            setConnecting(false);
            props.onClose();
            history.push(`/${conv._id}`);
        } catch (err: any) {
            setError(err.response?.data ?? err.message);
            setConnecting(false);
        }
    };

    return (
        <form onSubmit={handleConnect} autoComplete="off">
            <TextField
                fullWidth
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value?.toLowerCase()!)}
                autoFocus
                placeholder="username"
                label="Enter username here"
            />
            {error && (
                <Alert style={{ marginTop: 10 }} severity="error">
                    {error}
                </Alert>
            )}
            <div className="text-right" style={{ marginTop: "1rem" }}>
                <Button onClick={props.onClose} color="secondary">
                    Cancel
                </Button>
                <Button type="submit" disabled={!username} color="primary">
                    Connect
                    {isConnecting && <CircularProgress size={14} />}
                </Button>
            </div>
        </form>
    );
}
