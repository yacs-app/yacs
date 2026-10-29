import { useState, useEffect } from "react";
import { List, ListItem, ListItemText, Alert, ListItemButton } from "src/components/ui";
import { Loading } from "src/components/ui";
import Axios from "axios";
import * as downloadAction from "../download/action";

interface YoutubeInfoResponse {
  title: string;
  formats: IYoutubeInfo[];
}

interface IProps {
  link: string;
}
interface IYoutubeInfo {
  itag: string;
  url: string;
  container: string;
  quality: string;
  qualityLabel: string;
}
export function Youtube(props: IProps) {
  const [isFetching, setFetching] = useState(false);
  const [infos, setInfos] = useState<IYoutubeInfo[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [isDownloadStarted] = useState(false);
  useEffect(() => {
    setFetching(true);
    setError("");
    Axios.get<YoutubeInfoResponse>(`/api/ytdl/info?link=${encodeURIComponent(props.link)}`)
      .then(({ data }) => {
        setFetching(false);
        setTitle(data.title);
        setInfos(data.formats);
      })
      .catch((err) => {
        setFetching(false);
        setError(err.response?.data ?? err.message);
      });
  }, []);

  if (isFetching) {
    return <Loading containerStyle={{ minHeight: 400 }} />;
  }

  function handleDownload(info: IYoutubeInfo) {
    downloadAction.add(info.url, `${title}.${info.container}`);
    // setDownloadStarted(true);
    // const a = document.createElement("a");
    // a.href = info.url;
    // a.target = "_blank";
    // a.download = ;
    // a.click();
  }

  return (
    <List>
      {isDownloadStarted && (
        <ListItem>
          <span style={{ color: "green" }}>Please wait... download will be started soon.</span>
        </ListItem>
      )}
      {infos.map((info) => (
        <ListItemButton key={info.itag} onClick={() => handleDownload(info)}>
          <ListItemText primary={`${info.qualityLabel}`} secondary={`${title}.${info.container}`} />
        </ListItemButton>
      ))}
      {error && (
        <ListItem>
          <Alert severity="error">{error}</Alert>
        </ListItem>
      )}
    </List>
  );
}
