import React, { useEffect, useState, useMemo } from "react";
import { RouteComponentProps } from "react-router-dom";
import App from "../layouts/App";
import { connect, useDispatch } from "react-redux";
import type { AppState, Dispatch } from "../../store";
import type { IConversation, IMessage } from "../../store/conversation/types";
import Alert from "@material-ui/lab/Alert";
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

import type { IUser } from "../../store/user/types";
import Axios from "axios";
import { DialogTitle } from "@material-ui/core";
import Loading from "../Loading";
import Time from "../../libs/Time";
import Switch from "@material-ui/core/Switch";
import SharableText from "../../libs/SharableText";
import Group from "./Group";
import defaultAvatar from "../../assets/avatar-male.webp";
import styled from "styled-components";

const Photo = styled.img`
    align-self: center;
    border-radius: 50%;
    width: 250px;
    box-shadow: 2px 2px 5px rgba(0,0,0,.3);
`;

interface IChatProps {
    conversation: IConversation;
}

function Chat(props: IChatProps) {
    const conversation = props.conversation;
    const user = conversation.user;
    return (
        <div>
            <br />
            <Card>
                <CardContent>
                    <div className="text-center">
                        <Photo alt={user?.name} src={conversation.user?.photo?.large ?? defaultAvatar} />
                    </div>
                    <div><strong>{conversation.user?.name}</strong></div>
                    <Divider style={{ margin: "10px 0" }} />
                    <div>
                        Created at&nbsp;
                        <Time value={conversation.createdAt} />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

interface IProps extends RouteComponentProps<{conversation: string}> {
    conversation?: IConversation;
    conversations: IConversation[];
    user: IUser;
}

function Details(props: IProps) {
    const handleBack = () => {
        props.history.goBack();
    };

    const conversation = props.conversation;
    if (!conversation) {
        return (
            <App title="Conversation" onBack={handleBack}>
                <Alert severity="error">Invalid conversation</Alert>
            </App>
        );
    }

    return (
        <App
            title={conversation.isGroup ? conversation.name : conversation.user?.name ?? "No Name"}
            onBack={handleBack}
        >
            { conversation.isGroup
                ? <Group user={props.user} conversations={props.conversations} conversation={conversation} />
                : <Chat conversation={conversation} />}
        </App>
    );
}

const mapState = (state: AppState, props: IProps) => ({
    user: state.auth.user!,
    conversation: state.conversation.data.find((c) => c._id === props.match.params.conversation),
    conversations: state.conversation.data
});
export default connect(mapState)(Details);
