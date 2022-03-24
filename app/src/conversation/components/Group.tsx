import React, { useState } from "react";
import { useDispatch } from "react-redux";
import type { Dispatch } from "../../store";
import type { IConversation } from "../types";
import Alert from "@material-ui/lab/Alert";
import TextField from "@material-ui/core/TextField";
import CircularProgress from "@material-ui/core/CircularProgress";
import Button from "@material-ui/core/Button";
import ExpansionPanel from "@material-ui/core/ExpansionPanel";
import ExpansionPanelDetails from "@material-ui/core/ExpansionPanelDetails";
import ExpansionPanelSummary from "@material-ui/core/ExpansionPanelSummary";
import ExpandMoreIcon from "@material-ui/icons/ExpandMore";
import Typography from "@material-ui/core/Typography";

import type { IUser } from "../../user/types";
import Axios from "axios";
import Switch from "@material-ui/core/Switch";
import SharableText from "../../../libs/SharableText";
import GroupUsers from "./GroupUsers";
import { AssignCode } from "../../message/components/Welcome";

interface IGroupDetailProps {
    conversation: IConversation;
    user: IUser;
}
function GroupDetail(props: IGroupDetailProps) {
    const [isUpdating, setUpdating] = useState(false);
    const [success, setSuccess] = useState("");
    const [isPublic, setPublic] = useState(props.conversation.isPublic);
    const dispatch = useDispatch<Dispatch>();
    const isAdmin = props.conversation.userId === props.user._id;
    const handleSave = async (e: any) => {
        e.preventDefault();
        setUpdating(true);
        const name = e.target.elements.name.value;
        const { data } = await Axios.put(`/api/conversations/${props.conversation._id}`, { name, isPublic });
        dispatch({
            type: "@@conversation/update",
            payload: { _id: props.conversation._id, name, isPublic },
        });
        setUpdating(false);
        setSuccess("Updated successfully");
    };

    return (
        <form onSubmit={handleSave} style={{ flex: 1 }}>
            <TextField
                defaultValue={props.conversation.name}
                name="name"
                label="Group name"
                placeholder="Enter group name"
                fullWidth
            />
            {isAdmin && (
                <div className="text-right mt-5 mb-5">
                    Public group <Switch checked={isPublic} onChange={() => setPublic(!isPublic)} />
                </div>
            )}
            {props.conversation.isPublic && (
                <SharableText
                    className="mt-5"
                    title="YACS Group"
                    text={`Join ${props.conversation.name} group`}
                    url={`${location.origin}/${props.conversation._id}`}
                    onCopy={() => setSuccess("Link has been copied")}
                />
            )}
            {success && (
                <Alert className="mt-5" onClose={() => setSuccess("")}>
                    {success}
                </Alert>
            )}
            <div className="text-right mt-5">
                <Button type="submit" color="primary">
                    Update&nbsp;
                    {isUpdating && <CircularProgress color="inherit" size={12} />}
                </Button>
            </div>
        </form>
    );
}

interface IGroupProps {
    user: IUser;
    conversation: IConversation;
    conversations: IConversation[];
}

export default function Group(props: IGroupProps) {
    const isAdmin = props.user._id === props.conversation.userId;
    return (
        <div style={{ overflowX: "auto", padding: "15px 0" }}>
            <ExpansionPanel defaultExpanded>
                <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography>Details</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails>
                    <GroupDetail user={props.user} conversation={props.conversation} />
                </ExpansionPanelDetails>
            </ExpansionPanel>
            <ExpansionPanel>
                <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography>Users</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails>
                    <GroupUsers user={props.user} conversation={props.conversation} conversations={props.conversations} />
                </ExpansionPanelDetails>
            </ExpansionPanel>
            {isAdmin && (
                <ExpansionPanel>
                    <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography>Share link to connect</Typography>
                    </ExpansionPanelSummary>
                    <ExpansionPanelDetails>
                        <AssignCode conversation={props.conversation} />
                    </ExpansionPanelDetails>
                </ExpansionPanel>
            )}
        </div>
    );
}
