import React, { useState, useEffect } from "react";
import * as authAction from "../../src/auth/auth.action";
import { useDispatch } from "react-redux";
import TextField from "@material-ui/core/TextField";
import Snackbar from "@material-ui/core/Snackbar";
import { Button } from "ui";
import { IUser } from "../../src/user/types";
import Avatar from "./Avatar";
import { Tags, TagsProps } from "ui/lib/tags";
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
                <Tags
                    label="What are you?"
                    placeholder="Doctor / Launderer"
                    value={tags}
                    onChange={(t) => setTags(t)}
                    options={options}
                />
            </div>
            <br />
            <div style={{ textAlign: "right", paddingTop: 10 }}>
                <Button loading={progressing} type="submit" color="primary">
                    Save
                </Button>
            </div>
            <Snackbar message={message} open={Boolean(message)} onClose={() => setMessage("")} />
        </form>
    );
}
