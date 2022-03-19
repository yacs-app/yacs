/* eslint-disable max-len */
import React, { useState } from "react";
import { RouteComponentProps } from "react-router-dom";
import App from "../../../components/layouts/App";
import { connect } from "react-redux";
import type { AppState } from "../../store";
import type { IConversation } from "../types";
import Alert from "@material-ui/lab/Alert";
import Card from "@material-ui/core/Card";
import CardContent from "@material-ui/core/CardContent";
import Divider from "@material-ui/core/Divider";
import type { IUser } from "../../user/types";
import Time from "../../../libs/Time";
import Group from "./Group";
import defaultAvatar from "../../../assets/avatar-male.webp";
import styled from "styled-components";
import { Dialog, IconButton, useTheme } from "@material-ui/core";
import IconClose from "@material-ui/icons/Close";
import useMediaQuery from "@material-ui/core/useMediaQuery";
import { Text } from "../../../components/ui/text";

const Photo = styled.img`
    align-self: center;
    border-radius: 50%;
    width: 250px;
    border: 5px solid #fff;
    box-shadow: 2px 2px 5px rgba(0, 0, 0, 0.3);
`;

interface IChatProps {
    conversation: IConversation;
}

function Chat(props: IChatProps) {
    const conversation = props.conversation;
    const user = conversation.user;
    const [fullscreen, setFullscreen] = useState(false);
    const theme = useTheme();
    const fs = useMediaQuery(theme.breakpoints.down("sm"));
    return (
        <div>
            <br />
            <Card>
                <CardContent>
                    <div className="text-center">
                        <Photo
                            onClick={() => setFullscreen(true)}
                            alt={user?.name}
                            src={conversation.user?.photo?.large ?? defaultAvatar}
                        />
                    </div>
                    <div>
                        <strong>{conversation.user?.name}</strong>
                    </div>
                    <Divider style={{ margin: "10px 0" }} />
                    <div>
                        <Text>{conversation.user?.about!}</Text>
                    </div>
                    <Divider style={{ margin: "10px 0" }} />
                    <div>
                        Created at&nbsp;
                        <Time value={conversation.createdAt} />
                    </div>
                </CardContent>
            </Card>
            {conversation.user?.photo?.large && (
                <Dialog
                    fullScreen={fs}
                    PaperProps={{ style: { background: "transparent", justifyContent: "center" } }}
                    open={fullscreen}
                    onClose={() => setFullscreen(false)}
                >
                    <IconButton onClick={() => setFullscreen(false)} style={{ position: "fixed", right: 20, top: 20 }}>
                        <IconClose />
                    </IconButton>
                    <div>
                        <img style={{ maxWidth: "100%" }} alt={conversation.user.name} src={conversation.user?.photo?.large} />
                    </div>
                </Dialog>
            )}
        </div>
    );
}

interface IProps extends RouteComponentProps<{ conversation: string }> {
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
        <App title={conversation.isGroup ? conversation.name : conversation.user?.name ?? "No Name"} onBack={handleBack}>
            {conversation.isGroup ? (
                <Group user={props.user} conversations={props.conversations} conversation={conversation} />
            ) : (
                <Chat conversation={conversation} />
            )}
        </App>
    );
}

const mapState = (state: AppState, props: IProps) => ({
    user: state.auth.user!,
    conversation: state.conversation.data.find((c) => c._id === props.match.params.conversation),
    conversations: state.conversation.data
});
export default connect(mapState)(Details);
