import React, { useState } from "react";
import { UPDATE, IConversation } from "../../store/conversation/types";
import Alert from "@material-ui/lab/Alert";
import { useDispatch } from "react-redux";
import TextField from "@material-ui/core/TextField";
import Button from "@material-ui/core/Button";
import CircularProgress from "@material-ui/core/CircularProgress";
import DialogActions from "@material-ui/core/DialogActions";
import DialogContent from "@material-ui/core/DialogContent";
import DialogTitle from "@material-ui/core/DialogTitle";
import Axios from "axios";
import { useHistory } from "react-router-dom";

interface IProps {
    onClose(): void;
}
export function Connect(props: IProps) {
    const [isConnecting, setConnecting] = useState(false);
    const [error, setError] = useState("");
    const [username, setUsername] = useState("");
    const dispatch = useDispatch();
    const history = useHistory();
    const handleConnect = async (e: any) => {
        e.preventDefault();
        setConnecting(true);
        try {
            const { data } = await Axios.post<IConversation>(`/api/connect/${username}`);
            setConnecting(false);
            dispatch({
                type: UPDATE,
                payload: data
            });
            props.onClose();
            history.push(`/${data._id}`);
        } catch (err: any) {
            setError(err.response?.data ?? err.message);
            setConnecting(false);
        }
    };

    return (
        <form onSubmit={handleConnect}>
            <DialogTitle>Connect</DialogTitle>
            <DialogContent>
                <TextField
                    fullWidth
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
            </DialogContent>
            <DialogActions>
                <Button onClick={props.onClose} color="secondary">
                    Cancel
                </Button>
                <Button type="submit" disabled={!username} color="primary">
                    Connect
                    {isConnecting && <CircularProgress size={14} />}
                </Button>
            </DialogActions>
        </form>
    );
}
