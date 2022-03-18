import React, { useState, useEffect } from "react";
import * as authAction from "../../store/auth/action";
import { useDispatch } from "react-redux";
import TextField from "@material-ui/core/TextField";
import Snackbar from "@material-ui/core/Snackbar";
import Button from "@material-ui/core/Button";
import CircularProgress from "@material-ui/core/CircularProgress";
import { IUser } from "../../store/user/types";
import Avatar from "./Avatar";
import { Tags, TagsProps } from "../ui/tags";
import axios from "axios";

export default function Profile(props: { user: IUser }) {
    const [name, setName] = useState(props.user.name);
    const [options, setOptions] = useState([]);
    const [about, setAbout] = useState("");
    const [tags, setTags] = useState<TagsProps["value"]>([]);
    const [progressing, setProgress] = useState(false);
    useEffect(() => {
        axios.get("/api/profile/labels").then(({ data }) => setOptions(data));
    }, []);
    useEffect(() => {
        setName(props.user?.name ?? "");
        setAbout(props.user.about ?? "");
        setTags(props.user.label ?? []);
    }, [props.user]);
    const [message, setMessage] = useState("");
    const dispatch = useDispatch();
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setProgress(true);
        await dispatch(authAction.update({ name, about, label: tags }));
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
                    fullWidth
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
                <TextField
                    label="About your self"
                    fullWidth
                    style={{ marginTop: "0.25rem" }}
                    placeholder="Write something about yourself"
                    value={about}
                    multiline
                    onChange={(e) => setAbout(e.target.value)}
                />
                <Tags label="Add Label" value={tags} onChange={(t) => setTags(t)} options={options} />
            </div>
            <br />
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
