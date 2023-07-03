import React, { useState } from "react";
import { ADD as ADD_CONVERSATION } from "../types";
import { Alert, Button, TextField } from "ui";
import { useHistory } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Dispatch } from "../../store";
import { acceptCode } from "../conversation.service";

interface IProps {
    onClose(): void;
}
export function AcceptCode(props: IProps) {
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
            const conversation = await acceptCode(code);
            dispatch({
                type: ADD_CONVERSATION,
                payload: conversation,
            });
            props.onClose();
            history.push(`/${conversation._id}`);
        } catch (err: any) {
            setError(err.response.data ?? err.message);
        }
        setLoading(false);
    };

    return (
        <form onSubmit={handleAccept} autoComplete="off">
            <TextField
                autoComplete="off"
                autoFocus
                label="Do you have invitation code ?"
                onChange={(e) => setCode(e.target.value)}
                value={code}
                style={{ width: "100%" }}
                placeholder="Enter your invitation code"
            />
            <div style={{ paddingTop: 10, color: "#666", fontSize: "0.9em" }}>
                Type <strong>Help</strong> to talk to the developer.
            </div>
            {error && (
                <Alert style={{ marginTop: 10 }} onClose={() => setError("")} severity="error">
                    {error}
                </Alert>
            )}
            <br />
            <div className="text-right">
                <Button onClick={props.onClose} color="secondary">
                    Cancel
                </Button>
                <Button loading={isLoading} type="submit" color="primary" disabled={!code}>
                    Accept
                </Button>
            </div>
        </form>
    );
}
