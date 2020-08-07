import React, { useMemo } from "react";
import { IDownload } from "../../store/download/type";
import {
    ListItem,
    ListItemAvatar,
    Avatar,
    ListItemText,
    LinearProgress,
    Box,
    Typography,
    CircularProgress
} from "@material-ui/core";
import DownloadIcon from "@material-ui/icons/CloudDownload";
import * as downloadAction from "../../store/download/action";

interface IProps {
    download: IDownload;
}

function LinearProgressWithLabel({ value }: { value: number }) {
    return (
        <Box display="flex" alignItems="center">
            <Box width="100%" mr={1}>
                <LinearProgress variant="determinate" value={value} />
            </Box>
            <Box minWidth={35}>
                <Typography variant="body2" color="textSecondary">{`${Math.round(value)}%`}</Typography>
            </Box>
        </Box>
    );
}

export default function DownloadListItem(props: IProps) {
    const download = props.download;
    const percent = useMemo(() => Math.round((download.downloaded * 100) / download.total), [props.download.downloaded]);
    const handleCancel = () => {
        if (!confirm("Are you sure to cancel download?")) {
            return;
        }
        downloadAction.cancel(download);
    };

    return (
        <ListItem button onClick={handleCancel}>
            <ListItemAvatar>
                <Avatar style={{ backgroundColor: "teal" }}>
                    <DownloadIcon />
                </Avatar>
            </ListItemAvatar>
            <ListItemText primary={<LinearProgressWithLabel value={percent} />} secondary={download.name} />
        </ListItem>
    );
}
