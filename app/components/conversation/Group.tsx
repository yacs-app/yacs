import React, { useState, useEffect } from "react";
import { connect, useDispatch } from "react-redux";
import type { AppState, Dispatch } from "../../store";
import type { IConversation, IMessage } from "../../store/conversation/types";
import Alert from "@material-ui/lab/Alert";
import TextField from "@material-ui/core/TextField";
import Card from "@material-ui/core/Card";
import CardContent from "@material-ui/core/CardContent";
import CardHeader from "@material-ui/core/CardHeader";
import IconButton from "@material-ui/core/IconButton";
import CloseIcon from "@material-ui/icons/Close";
import AddIcon from "@material-ui/icons/Add";
import Avatar from "@material-ui/core/Avatar";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import ListItemSecondaryAction from "@material-ui/core/ListItemSecondaryAction";
import ListItemText from "@material-ui/core/ListItemText";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogActions from "@material-ui/core/DialogActions";
import CircularProgress from "@material-ui/core/CircularProgress";
import Checkbox from "@material-ui/core/Checkbox";
import { toThumb, colors } from "../name";
import Button from "@material-ui/core/Button";
import Divider from "@material-ui/core/Divider";
import ExpansionPanel from "@material-ui/core/ExpansionPanel";
import ExpansionPanelActions from "@material-ui/core/ExpansionPanelActions";
import ExpansionPanelDetails from "@material-ui/core/ExpansionPanelDetails";
import ExpansionPanelSummary from "@material-ui/core/ExpansionPanelSummary";
import ExpandMoreIcon from "@material-ui/icons/ExpandMore";
import Typography from "@material-ui/core/Typography";

import type { IUser } from "../../store/user/types";
import Axios from "axios";
import Time from "../../libs/Time";
import Switch from "@material-ui/core/Switch";
import SharableText from "../../libs/SharableText";
import GroupUsers from "./GroupUsers";
import { AssignCode } from "../chat/Welcome";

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
            payload: { _id: props.conversation._id, name, isPublic }
        });
        setUpdating(false);
        setSuccess("Updated successfully");
    };

    return (
        <form onSubmit={handleSave} style={{ flex: 1 }}>
            <TextField defaultValue={props.conversation.name} name="name" label="Group name" placeholder="Enter group name" fullWidth />
            {isAdmin && (
                <div className="text-right mt-5 mb-5">
                    Public group
                    {' '}
                    <Switch checked={isPublic} onChange={() => setPublic(!isPublic)} />
                </div>
            )}
            { props.conversation.isPublic && (
                <SharableText
                    className="mt-5"
                    title="YACS Group"
                    text={`Join ${props.conversation.name} group`}
                    url={`${location.origin}/${props.conversation._id}`}
                    onCopy={() => setSuccess("Link has been copied")}
                />
            ) }
            {success && <Alert className="mt-5" onClose={() => setSuccess("")}>{success}</Alert>}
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
                <ExpansionPanelSummary
                    expandIcon={<ExpandMoreIcon />}
                >
                    <Typography>Details</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails>
                    <GroupDetail user={props.user} conversation={props.conversation} />
                </ExpansionPanelDetails>
            </ExpansionPanel>
            <ExpansionPanel>
                <ExpansionPanelSummary
                    expandIcon={<ExpandMoreIcon />}
                >
                    <Typography>Users</Typography>
                </ExpansionPanelSummary>
                <ExpansionPanelDetails>
                    <GroupUsers
                        user={props.user}
                        conversation={props.conversation}
                        conversations={props.conversations}
                    />
                </ExpansionPanelDetails>
            </ExpansionPanel>
            {isAdmin && (
                <ExpansionPanel>
                    <ExpansionPanelSummary
                        expandIcon={<ExpandMoreIcon />}
                    >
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
