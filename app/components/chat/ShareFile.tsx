import React, { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import styled from "styled-components";
import Box from "@material-ui/core/Box";

import FileIcon from "@material-ui/icons/FileCopyOutlined";
import ImageIcon from "@material-ui/icons/Image";
// cspell:disable-next
import PDFICon from "@material-ui/icons/PictureAsPdf";
// cspell:disable-next
import AudioIcon from "@material-ui/icons/Audiotrack";
import VideoIcon from "@material-ui/icons/VideoLibrary";
import SheetIcon from "../../assets/microsoft-excel.svg";
import AndroidIcon from "@material-ui/icons/Android";
import ArchiveIcon from "@material-ui/icons/Archive";
import ExeIcon from "../../assets/exe.svg";

import { IMessage, MessageStatus } from "../../store/conversation/types";
import { Button, LinearProgress as Progress, CircularProgress as Loader } from "@material-ui/core";
import * as messageAction from "../../store/message/action";
import { EventEmitter } from "events";

const styles = {
    icon: {
        fontSize: 50,
        fill: "teal"
    },
    description: {
        display: "flex",
        textAlign: "right",
        flexDirection: "column",
        justifyContent: "center",
        paddingLeft: 10,
        width: 180
    },
    type: {
        color: "#666",
        fontSize: "0.9em"
    },
    progress: {
        position: "absolute",
        top: 0,
        left: 0
    }
};

function humanFileSize(bytes: number) {
    const thresh = 1024;
    if (Math.abs(bytes) < thresh) {
        return `${bytes} B`;
    }
    const units = ["kB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
    let u = -1;
    do {
        bytes /= thresh;
        ++u;
    } while (Math.abs(bytes) >= thresh && u < units.length - 1);
    return `${bytes.toFixed(1)} ${units[u]}`;
}

const cancellable = (message: IMessage) => {
    if (message.status !== MessageStatus.CANCELLED && message.status !== MessageStatus.COMPLETED) {
        return true;
    }
    return false;
};
const acceptable = (message: IMessage) => !message.isAuthor && message.status < MessageStatus.ACCEPTED && !message.error;

function renderIcon(mime: string) {
    const [category, type] = mime.split("/");

    // eslint-disable-next-line default-case
    switch (type) {
    case "pdf":
        // cspell:disable-next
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

    switch (category) {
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

interface IProps {
    message: IMessage;
}

export default function ShareFile({ message }: IProps) {
    const [progress, transferRate] = useProgress(message.sender || message.receiver);
    const size = useMemo(() => humanFileSize(message.size ?? 0), []);
    const icon = useMemo(() => renderIcon(message.mime!), []);
    const dispatch = useDispatch();
    const [isAccepting, setAccepting] = useState(false);

    const isCancellable = useMemo(() => cancellable(message), [message.status, message.error]);
    const isAcceptable = useMemo(() => acceptable(message), [message.status]);

    const handleAccept = async () => {
        setAccepting(true);
        await dispatch(messageAction.acceptFile(message));
        setAccepting(false);
    };

    return (
        <div>
            <Box display="flex" flexDirection="row" justifyContent="space-between">
                {icon}
                <div style={styles.description as any}>
                    <div>
                        <strong>{size}</strong>
                    </div>
                    <div style={styles.type}>{message.mime}</div>
                </div>
            </Box>
            {progress > 0 && progress < 100 && (
                <ProgressContainer>
                    <Progress variant="determinate" value={progress} />
                    <span>
                        {progress}
                        {' '}
                        %
                    </span>
                    &nbsp;|&nbsp;
                    <span>
                        {humanFileSize(transferRate)}
                        /s
                    </span>
                </ProgressContainer>
            )}
            <div>{message.text}</div>
            <div style={{ textAlign: "right", marginTop: 5 }}>
                {isAcceptable && (
                    <Button onClick={handleAccept} size="small" color="primary">
                        Accept
                        {isAccepting && <Loader style={{ marginLeft: 2 }} size={12} thickness={4} />}
                    </Button>
                )}
                {isCancellable && (
                    <Button size="small" color="secondary" onClick={() => dispatch(messageAction.cancelFile(message))}>
                        Cancel
                    </Button>
                )}
            </div>
        </div>
    );
}

function useProgress(emitter?: EventEmitter) {
    const [progress, setProgress] = useState(0);
    const [transferRate, setTransferRate] = useState(0);
    useEffect(() => {
        if (!emitter) {
            return;
        }
        const handleProgress = (file: File, bytes: number) => setProgress(Math.ceil((bytes * 100) / file.size));
        emitter.on("progress", handleProgress);
        emitter.on("transferrate", setTransferRate);
        return () => {
            emitter.off("transferrate", setTransferRate);
            emitter.off("progress", handleProgress);
        };
    }, [emitter]);
    return [progress, transferRate];
}
