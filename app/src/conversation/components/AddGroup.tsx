import React, { useState } from "react";

import { Button, TextField, Switch, CircularProgress as Progress, DialogTitle, DialogContent, DialogActions } from "ui";
import Axios from "axios";
import { useHistory } from "react-router-dom";
import { IConversation } from "../types";

interface IProps {
    onClose(): void;
}
export default function AddGroup(props: IProps) {
    const [isPublic, setPublic] = useState(false);
    const [name, setName] = useState("");
    const [progress, setProgress] = useState(false);
    const history = useHistory();

    const handleAdd = async (e: any) => {
        e.preventDefault();
        setProgress(true);
        const { data } = await Axios.post<IConversation>("/api/conversations", { isGroup: true, isPublic, name });
        setProgress(false);
        props.onClose();
        history.push(`/${data._id}`);
    };

    return (
        <form onSubmit={handleAdd}>
            <DialogTitle>New group</DialogTitle>
            <DialogContent>
                <TextField
                    onChange={(e) => setName(e.target.value)}
                    autoFocus
                    fullWidth
                    label="Group name"
                    placeholder="Enter group name"
                    value={name}
                />
                <div className="text-right mt-5">
                    <span onClick={() => setPublic(!isPublic)}>Allow any fucking monsters to connect.</span>
                    <Switch checked={isPublic} onChange={() => setPublic(!isPublic)} />
                </div>
            </DialogContent>
            <DialogActions>
                <Button onClick={props.onClose} color="secondary">
                    Cancel
                </Button>
                <Button color="primary" type="submit" disabled={!name}>
                    Add&nbsp;
                    {progress && <Progress color="inherit" size={12} />}
                </Button>
            </DialogActions>
        </form>
    );
}
