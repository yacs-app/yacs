import { useMemo } from "react";
import { type IDownload } from "../../download/type";
import { ListItemAvatar, Avatar, ListItemText, LinearProgress, Box, Typography, ListItemButton } from "ui";
import { CloudDownload as DownloadIcon } from "ui/icons";
import * as downloadAction from "../../download/action";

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
    const percent = useMemo(() => Math.round((download.downloaded * 100) / download.total), [download.downloaded]);
    const handleCancel = () => {
        if (!confirm("Are you sure to cancel download?")) {
            return;
        }
        downloadAction.cancel(download);
    };

    return (
        <ListItemButton onClick={handleCancel}>
            <ListItemAvatar>
                <Avatar style={{ backgroundColor: "teal" }}>
                    <DownloadIcon />
                </Avatar>
            </ListItemAvatar>
            <ListItemText primary={<LinearProgressWithLabel value={percent} />} secondary={download.name} />
        </ListItemButton>
    );
}
