import React, { useMemo, useState } from "react";
import {useDispatch} from "react-redux";
import styled from "styled-components";
import Box from "@material-ui/core/Box";
import Svg from "@material-ui/core/SvgIcon";

import FileIcon from "@material-ui/icons/FileCopyOutlined";
import ImageIcon from "@material-ui/icons/Image";
import PDFICon from "@material-ui/icons/PictureAsPdf";
import AudioIcon from "@material-ui/icons/Audiotrack";
import Assignment from "@material-ui/icons/Assignment"
import CancelIcon from "@material-ui/icons/Close";
import VideoIcon from "@material-ui/icons/VideoLibrary";
import ErrorIcon from "@material-ui/icons/ErrorOutline";
import SheetIcon from "../../assets/microsoft-excel.svg";

import { IMessage, MessageStatus } from "../../store/conversation/types";
import { Button, LinearProgress as Progress, CircularProgress as Loader } from "@material-ui/core";
import * as messageAction from "../../store/message/action";

function Error({children}: {children: string}) {
    return (
        <div style={{color: "#f44336", fontSize:"0.9em"}}>
            <ErrorIcon style={{display: "inline-block", verticalAlign: "middle"}} />&nbsp;<span>{children}</span>
        </div>    
    )
}

interface IProps {
    message: IMessage;
}

function humanFileSize(bytes: number) {
    var thresh = 1024;
    if(Math.abs(bytes) < thresh) {
        return bytes + ' B';
    }
    var units = ['kB','MB','GB','TB','PB','EB','ZB','YB']
    var u = -1;
    do {
        bytes /= thresh;
        ++u;
    } while(Math.abs(bytes) >= thresh && u < units.length - 1);
    return bytes.toFixed(1)+' '+units[u];
}

const styles = {
    icon: {
        fontSize: 50
    },
    description: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        paddingLeft: 10
    },
    progress: {
        position: "absolute",
        top: 0,
        left: 0
    }
}

function renderIcon(mime: string) {
    if (mime === "application/pdf") {
        return <PDFICon style={styles.icon} />
    }
    if (mime === "application/vnd.ms-excel") {
        return <SheetIcon style={styles.icon} />;
    }
    const type = mime.split("/")[0];
    switch(type) {
        case "audio":
            return <AudioIcon style={styles.icon} />;
        case "video":
            return <VideoIcon style={styles.icon} />;
        case "image":
            return <ImageIcon style={styles.icon} />;
        default:
            return <FileIcon style={styles.icon} />;
    }
}

export default function ShareFile({message}: IProps) {
    const size = useMemo(() => humanFileSize(message.size ?? 0), []);
    const icon = useMemo(() => renderIcon(message.mime!), []);
    const dispatch = useDispatch();
    const isAuthor = message.isAuthor;
    const [ isAccepting, setAccepting ] = useState(false);

    const actionRequired = !isAuthor && message.status < MessageStatus.ACCEPTED;
    console.log({actionRequired}, message.status);

    const handleAccept = async () => {
        setAccepting(true);
        await dispatch(messageAction.acceptFile(message));
        setAccepting(false);
    }

    const handleReject = () => {
        dispatch(messageAction.rejectFile(message));
    }

    return (
        <div>
            <Box display="flex" flexDirection="row">
                {icon}
                <div style={styles.description as any}>
                    <div><strong>{size}</strong></div>
                    <div style={{maxWidth: 180}}>{message.mime}</div>
                </div>
            </Box>
            { message.status === MessageStatus.PROGRESS && <div>
                <Progress variant="determinate" value={message.progress} />
                <span>{message.progress} %</span>
            </div> }
            { actionRequired && <><Button onClick={handleAccept} size="small" color="primary">Accept{ isAccepting && <Loader style={{marginLeft: 2}} size={12} thickness={4} />}</Button>
            <Button onClick={handleReject} size="small" color="secondary">Reject</Button></>}
            { message.error && <Error>{message.error}</Error> }
        </div>
    );
}