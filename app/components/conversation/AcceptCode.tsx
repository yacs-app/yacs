import React, { useState } from "react";
import {
    IConversation,
    ADD as ADD_CONVERSATION,
} from "../../store/conversation/types";
import Button from "@material-ui/core/Button";
import Progress from "@material-ui/core/CircularProgress";
import TextField from "@material-ui/core/TextField";
import Alert from "@material-ui/lab/Alert";
import Axios from "axios";
import { useHistory } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Dispatch } from "../../store";
import DialogActions from "@material-ui/core/DialogActions";
import DialogContent from "@material-ui/core/DialogContent";

interface IProps {
    onClose(): void;
}
export default (props: IProps) => {
    const [code, setCode] = useState("");
    const [isLoading, setLoading] = useState(false);
    const [error, setError] = useState<string>();
    const history = useHistory();
    const dispatch = useDispatch<Dispatch>();
    const handleAccept = async (e: any) => {
        e.preventDefault();
        if (isLoading) {
            return;
        }
        setLoading(true);
        try {
            const { data } = await Axios.post<IConversation>(
                "/api/conversations/accept",
                { code }
            );
            dispatch({
                type: ADD_CONVERSATION,
                payload: data,
            });
            props.onClose();
            history.push(`/${data._id}`);
        } catch (err) {
            setError(err.response.data ?? err.message);
        }
        setLoading(false);
    };

    return (
        <form onSubmit={handleAccept}>
            <DialogContent>
                <TextField
                    autoFocus
                    label="Do you have invitation code ?"
                    onChange={(e) => setCode(e.target.value)}
                    value={code}
                    style={{ width: "100%" }}
                    placeholder="Enter your invitation code"
                />
                <div
                    style={{ paddingTop: 10, color: "#666", fontSize: "0.9em" }}
                >
                    Type
                    <strong>Help</strong>
                    to talk to the developer.
                </div>

                {error && (
                    <Alert
                        style={{ marginTop: 10 }}
                        onClose={() => setError("")}
                        severity="error"
                    >
                        {error}
                    </Alert>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={props.onClose} color="secondary">
                    Cancel
                </Button>
                <Button type="submit" color="primary" disabled={!code}>
                    Accept
                    {isLoading && <Progress size={16} thickness={5} />}
                </Button>
            </DialogActions>
        </form>
    );
};
