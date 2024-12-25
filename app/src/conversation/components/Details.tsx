/* eslint-disable max-len */
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import App from "../../layouts/App";
import type { AppState } from "../../store";
import type { IConversation } from "../types";

import type { IUser } from "../../user/types";
import Group from "./Group";
import styled from "styled-components";
import { Text } from "ui/lib/text";
import { avatarMale as defaultAvatar } from "../../user/assets";
import { Time, Dialog, IconButton, Divider, Card, Alert, CardContent, useMediaQuery, useTheme } from "ui";
import { Close as IconClose } from "ui/icons";
import { useSelector } from "react-redux";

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

export default function Details() {
    const params = useParams<{ conversation: string }>();
    const navigate = useNavigate();
    const handleBack = () => {
        navigate(-1);
    };
    const conversations = useSelector<AppState, IConversation[]>((state) => state.conversation.data);
    const conversation = useSelector<AppState, IConversation | undefined>((state) =>
        state.conversation.data.find((c) => c._id === params.conversation),
    );
    const user = useSelector<AppState, IUser>((state) => state.auth.user as IUser);
    if (!conversation) {
        return (
            <App title="Conversation" onBack={handleBack}>
                <Alert severity="error">Invalid conversation</Alert>
            </App>
        );
    }

    return (
        <App title={conversation.isGroup ? conversation.name : (conversation.user?.name ?? "No Name")} onBack={handleBack}>
            {conversation.isGroup ? (
                <Group user={user} conversations={conversations} conversation={conversation} />
            ) : (
                <Chat conversation={conversation} />
            )}
        </App>
    );
}
