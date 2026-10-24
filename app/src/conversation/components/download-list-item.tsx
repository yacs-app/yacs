import { useMemo } from "react";
import { type IDownload } from "../../download/type";
import { ListItemAvatar, Avatar, ListItemText, LinearProgress, Box, Typography, ListItemButton } from "src/ui";
import { CloudDownload as DownloadIcon } from "src/ui/icons";
import * as downloadAction from "../../download/action";

interface IProps {
  download: IDownload;
}

interface LinearProgressWithLabelProps {
  value: number;
}

function LinearProgressWithLabel({ value }: LinearProgressWithLabelProps) {
  return (
    <Box sx={{ display: "flex", alignItems: "center" }}>
      <Box sx={{ width: "100%", mr: 1 }}>
        <LinearProgress variant="determinate" value={value} />
      </Box>
      <Box sx={{ minWidth: 35 }}>
        <Typography variant="body2" color="textSecondary">{`${Math.round(value)}%`}</Typography>
      </Box>
    </Box>
  );
}

export default function DownloadListItem(props: IProps) {
  const download = props.download;
  const percent = useMemo(() => Math.round((download.downloaded * 100) / download.total), [download.downloaded]);
  function handleCancel() {
    if (!confirm("Are you sure to cancel download?")) {
      return;
    }
    downloadAction.cancel(download);
  }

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
