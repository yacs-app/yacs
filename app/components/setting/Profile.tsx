import React, { useState, useEffect } from "react";
import * as authAction from "../../store/auth/action";
import { useDispatch } from "react-redux";
import TextField from "@material-ui/core/TextField";
import Snackbar from "@material-ui/core/Snackbar";
import Button from "@material-ui/core/Button";
import CircularProgress from "@material-ui/core/CircularProgress";
import { IUser } from "../../store/user/types";
import { Radio, RadioGroup, FormControlLabel } from "@material-ui/core";

import Avatar from "./Avatar";

export default function Profile(props: { user: IUser }) {
    const [name, setName] = useState(props.user.name);
    const [gender, setGender] = useState("female");
    const [progressing, setProgress] = useState(false);
    useEffect(() => {
        setName(props.user?.name!);
    }, [props.user]);
    const [message, setMessage] = useState("");
    const dispatch = useDispatch();
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setProgress(true);
        await dispatch(authAction.update({ name }));
        setMessage("Updated successfully");
        setProgress(false);
    };

    return (
        <form onSubmit={handleSubmit}>
            <div className="text-center">
                <Avatar user={props.user} />
            </div>
            <div>
                <TextField
                    label="Your name"
                    style={{ width: "100%" }}
                    type="text"
                    placeholder="Enter your name"
                    value={name ?? ""}
                    onChange={(e) => setName(e.target.value)}
                />
            </div>
            <br />
            {/* <RadioGroup
                value={gender}
                onChange={({ target }) => setGender(target.value)}
                style={{ flexDirection: "row" }}
            >
                <FormControlLabel value="male" control={<Radio />} label="Male" />
                <FormControlLabel value="female" control={<Radio />} label="Female" />
                <FormControlLabel value="other" control={<Radio />} label="Other" />
            </RadioGroup> */}
            <div style={{ textAlign: "right", paddingTop: 10 }}>
                <Button type="submit" color="primary">
                    Save&nbsp;
                    {progressing && <CircularProgress color="inherit" size={12} />}
                </Button>
            </div>
            <Snackbar message={message} open={Boolean(message)} onClose={() => setMessage("")} />
        </form>
    );
}
