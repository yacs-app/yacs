import React, { useMemo, useState } from "react";
import {useDispatch} from "react-redux";
import styled from "styled-components";
import Box from "@material-ui/core/Box";

import FileIcon from "@material-ui/icons/FileCopyOutlined";
import ImageIcon from "@material-ui/icons/Image";
import PDFICon from "@material-ui/icons/PictureAsPdf";
import AudioIcon from "@material-ui/icons/Audiotrack";
import Assignment from "@material-ui/icons/Assignment"
import CancelIcon from "@material-ui/icons/Close";
import VideoIcon from "@material-ui/icons/VideoLibrary";
import SheetIcon from "../../assets/microsoft-excel.svg";
import AndroidIcon from "@material-ui/icons/Android";
import ArchiveIcon from "@material-ui/icons/Archive";
import SecurityIcon from "@material-ui/icons/Security";
import ExeIcon from "../../assets/exe.svg";

import { IMessage, MessageStatus } from "../../store/conversation/types";
import { Button, LinearProgress as Progress, CircularProgress as Loader } from "@material-ui/core";
import * as messageAction from "../../store/message/action";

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
        fontSize: 50,
    },
    description: {
        display: "flex",
        textAlign: "right",
        flexDirection: "column",
        justifyContent: "center",
        paddingLeft: 10,
        width: 180
    },
    progress: {
        position: "absolute",
        top: 0,
        left: 0
    }
}

function renderIcon(mime: string) {
    const [ category, type ] = mime.split("/");

    switch(type) {
        case "pdf":
            return <PDFICon style={styles.icon} />;
        case "vnd.ms-excel":
            return <SheetIcon style={styles.icon} />;
        case "vnd.android.package-archive":
            return <AndroidIcon style={styles.icon} />;
        case "vnd.rar":
            return <ArchiveIcon style={styles.icon} />;
        case "x-ms-dos-executable":
            return <ExeIcon style={styles.icon} />;
    }
   
    switch(category) {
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

const ProgressContainer = styled.div`
    display: flex;
    align-items: center;
    padding: 5px 0;
    .MuiLinearProgress-root {
        flex: 1;
        margin-right: 5px;
    }
`;

export default function ShareFile({message}: IProps) {
    const size = useMemo(() => humanFileSize(message.size ?? 0), []);
    const transferrate = useMemo(() => humanFileSize(message.transferrate ?? 0), [ message.transferrate ]);
    const icon = useMemo(() => renderIcon(message.mime!), []);
    const dispatch = useDispatch();
    const isAuthor = message.isAuthor;
    const [ isAccepting, setAccepting ] = useState(false);

    const actionRequired = !isAuthor && message.status < MessageStatus.ACCEPTED && !message.error;

    const handleAccept = async () => {
        setAccepting(true);
        await dispatch(messageAction.acceptFile(message));
        setAccepting(false);
    }
    const handleReject = () => {
        dispatch(messageAction.rejectFile(message));
    }
    const handleDownload = (e: any) => {
        e.preventDefault();
        if(message.receiver && message.receiver.file) {
            message.receiver.download();
        }
    }
    const isCancellable = message.status === MessageStatus.PROGRESS;
    const isDownlodable = message.status === MessageStatus.COMPLETED;
    const progress = message.progress;

    return (
        <div>
            <Box display="flex" flexDirection="row" justifyContent="space-between">
                {icon}
                <div style={styles.description as any}>
                    <div><strong>{size}</strong></div>
                    <div>{message.mime}</div>
                </div>
            </Box>
            { message.status === MessageStatus.PROGRESS && <ProgressContainer>
                <Progress variant="determinate" value={progress} />
                <span>{progress} %</span>
                &nbsp;|&nbsp;<span>{transferrate}/s</span>
            </ProgressContainer> }
            <div>{ isDownlodable ? <a href="#" onClick={handleDownload}>{message.text}</a> : message.text }</div> 
            { actionRequired && <><Button onClick={handleAccept} size="small" color="primary">Accept{ isAccepting && <Loader style={{marginLeft: 2}} size={12} thickness={4} />}</Button>
            <Button onClick={handleReject} size="small" color="secondary">Reject</Button></>}
            { isCancellable && <Button size="small" color="secondary" onClick={() => dispatch(messageAction.cancelFile(message))}>Cancell</Button> }
        </div>
    );
}