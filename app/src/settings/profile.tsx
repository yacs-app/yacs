import React, { useState, useEffect } from "react";
import * as authAction from "../auth/auth-action";
import { useDispatch } from "src/store/hooks";
import { Button, TextField, Snackbar } from "src/components/ui";
import type { IUser } from "../user/types";
import { Avatar } from "./avatar";
import { Tags, type TagsProps } from "src/components/ui";
import axios from "axios";
import { limits } from "@yacs/dto/limits";

interface ProfileProps {
  user: IUser;
}

export function Profile(props: ProfileProps) {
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
  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setProgress(true);
    await dispatch(authAction.update({ name, about, label: tags }));
    setMessage("Updated successfully");
    setProgress(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="text-center">
        <Avatar user={props.user} />
      </div>
      <div className="mt-6 flex flex-col gap-4">
        <TextField
          label="Your name"
          fullWidth
          type="text"
          placeholder="Enter your name"
          value={name}
          slotProps={{ htmlInput: { maxLength: limits.nameLength } }}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          label="About yourself"
          fullWidth
          placeholder="Write something about yourself"
          value={about}
          multiline
          minRows={2}
          maxRows={6}
          slotProps={{ htmlInput: { maxLength: limits.aboutLength } }}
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
        <Button loading={progressing} type="submit" color="primary" variant="contained">
          Save
        </Button>
      </div>
      <Snackbar message={message} open={Boolean(message)} onClose={() => setMessage("")} />
    </form>
  );
}
