import React, { useState } from "react";
import { IUser } from "../../store/user/types";
import { TextField, Switch, Button, CircularProgress } from "@material-ui/core";
import Alert from "@material-ui/lab/Alert";
import Axios from "axios";

interface IProps {
    user: IUser;
}
export default function PublicProfile(props: IProps) {
    const [ username, setUsername ] = useState(props.user.username);
    const [ success, setSuccess ] = useState("");
    const [ error, setError ] = useState("");
    const [ isSending, setSending ] = useState(false);
    const [ isPublic, setPublic ] = useState(props.user.isPublic ?? false);
    const [ isSwitching, setSwitching ] = useState(false);

    const handleSubmit = async (e: any) => {
        e.preventDefault();
        if (!username) {
            return;
        }
        setSending(true);
        try {
            await Axios.put(`/api/profile`, { username, isPublic });
            setSuccess("Profile has been updated");
            setError("");
        } catch(err) {
            setError(err.response?.data ?? err.message);
            setSuccess("");
        }
        setSending(false);
    }

    const handleSwitch = async () => {
        if (props.user.name) {
            setSwitching(true);
            try {
                await Axios.put(`/api/profile`, { isPublic: !isPublic });
                setSuccess(`Public profile has been ${!isPublic ? 'activated' : 'Deactivated'}.`);
            } catch(err) {
                setError(err.response?.data ?? err.message);
            }
            setSwitching(false);
        }
        setPublic(!isPublic);
    }

    return (
        <form onSubmit={handleSubmit}>
            <div style={{textAlign: "right"}}>
                Allow anyone to conenct to you by your username {isSwitching && <CircularProgress style={{display: "inline-block"}} color="secondary" size={14} /> }<Switch checked={isPublic}
                    onChange={handleSwitch}></Switch>
            </div>
            { isPublic && <div>
                <TextField
                    value={username}
                    onChange={e => setUsername(e.target.value)} style={{width: "100%"}}  label="Enter your username" placeholder="Username" />
                <div style={{textAlign:"right"}}>
                    <br/>
                    <Button type="submit" disabled={!username} color="primary">Save {isSending && <CircularProgress size={14} thickness={4} />}</Button>
                </div>
            </div> }
            {success && <Alert onClose={() => setSuccess("")}>{success}</Alert>}
            {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
        </form>
    )
}