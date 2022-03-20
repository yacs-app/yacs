import React, { useState, useEffect } from "react";
import {
    Modal, List, ListItem, Button, ListItemText
} from "@material-ui/core";
import Loading from "../../components/ui/Loading";
import Axios from "axios";
import Alert from "@material-ui/lab/Alert";
import * as downloadAction from "../download/action";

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
function Youtube(props: IProps) {
    const [isFetching, setFetching] = useState(false);
    const [infos, setInfos] = useState<IYoutubeInfo[]>([]);
    const [title, setTitle] = useState("");
    const [error, setError] = useState("");
    const [isDownloadStarted, setDownloadStarted] = useState(false);
    useEffect(() => {
        console.log("mounted");
        setFetching(true);
        setError("");
        Axios.get<{ title: string; formats: IYoutubeInfo[] }>(`/api/ytdl/info?link=${encodeURIComponent(props.link)}`)
            .then(({ data }) => {
                setFetching(false);
                setTitle(data.title);
                setInfos(data.formats);
            })
            .catch((err) => {
                setFetching(false);
                setError(err.response?.data ?? err.message);
            });
        return () => console.log("Unmounted");
    }, []);

    if (isFetching) {
        return <Loading containerStyle={{ minHeight: 400 }} />;
    }

    const handleDownload = (info: IYoutubeInfo) => {
        downloadAction.add(info.url, `${title}.${info.container}`);
        // setDownloadStarted(true);
        // const a = document.createElement("a");
        // a.href = info.url;
        // a.target = "_blank";
        // a.download = ;
        // a.click();
    };

    return (
        <List>
            {isDownloadStarted && (
                <ListItem>
                    <span style={{ color: "green" }}>Please wait... download will be started soon.</span>
                </ListItem>
            )}
            {infos.map((info) => (
                <ListItem key={info.itag} button onClick={() => handleDownload(info)}>
                    <ListItemText primary={`${info.qualityLabel}`} secondary={`${title}.${info.container}`} />
                </ListItem>
            ))}
            {error && (
                <ListItem>
                    <Alert severity="error">{error}</Alert>
                </ListItem>
            )}
        </List>
    );
}

export default Youtube;
