/* eslint-disable react/jsx-props-no-spreading */
import React from "react";
import { useDispatch } from "react-redux";
import * as messageAction from "../message.action";
import { IConversation } from "../../conversation/types";
import { useComposerHint } from "./hint";
import { sendFile } from "../../fileshare/fileshare.service";
import { Tooltip, IconButton, Box } from "ui";
import { AttachFile as FileIcon, Image as ImageIcon } from "ui/icons";

interface IProps {
    conversation: IConversation;
}
export default function FileUpload(props: IProps) {
    const dispatch = useDispatch();
    const hint = useComposerHint();
    const handleFileUpload = async (e: any) => {
        for (const file of e.target.files) {
            dispatch(messageAction.sendImage(props.conversation, file) as any);
        }
    };
    const handleSendFile = async (e: any) => {
        for (const file of e.target.files) {
            dispatch(sendFile(props.conversation, file) as any);
        }
    };

    return (
        <Box position="absolute" style={{ display: "inline-block", bottom: 10, left: 7 }}>
            <Tooltip {...hint}>
                <IconButton size="small" component="label">
                    <input multiple onChange={handleSendFile} style={{ display: "none" }} type="file" name="file" />
                    <FileIcon />
                </IconButton>
            </Tooltip>
            <IconButton size="small" component="label">
                <input
                    multiple
                    onChange={handleFileUpload}
                    style={{ display: "none" }}
                    accept="image/*"
                    type="file"
                    name="image"
                />
                <ImageIcon />
            </IconButton>
        </Box>
    );
}
