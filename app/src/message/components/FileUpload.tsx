/* eslint-disable react/jsx-props-no-spreading */
import React from "react";
import IconButton from "@material-ui/core/IconButton";
import ImageIcon from "@material-ui/icons/Image";
import { useDispatch } from "react-redux";
import * as messageAction from "../message.action";
import { IConversation } from "../../conversation/types";
import FileIcon from "@material-ui/icons/AttachFile";
import Box from "@material-ui/core/Box";
import Tooltip from "@material-ui/core/Tooltip";
import { useComposerHint } from "./hint";
import { sendFile } from "../../fileshare/fileshare.service";

interface IProps {
    conversation: IConversation;
}
export default function FileUpload(props: IProps) {
    const dispatch = useDispatch();
    const hint = useComposerHint();
    const handleFileUpload = async (e: any) => {
        for (const file of e.target.files) {
            dispatch(messageAction.sendImage(props.conversation, file));
        }
    };
    const handleSendFile = async (e: any) => {
        for (const file of e.target.files) {
            dispatch(sendFile(props.conversation, file));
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
