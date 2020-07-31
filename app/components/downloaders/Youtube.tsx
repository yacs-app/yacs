import React, { useState, useEffect } from "react";
import {
    Modal, List, ListItem, Button
} from "@material-ui/core";
import Loading from "../Loading";
import Axios from "axios";

interface IProps {
    link: string;
}
interface IYoutubeInfo {
    itag: string;
    container: string;
    quality: string;
    qualityLabel: string;
}
function Youtube(props: IProps) {
    const [isFetching, setFetching] = useState(false);
    const [infos, setInfos] = useState<IYoutubeInfo[]>([]);
    const [title, setTitle] = useState("");
    useEffect(() => {
        console.log("mounted");
        setFetching(true);
        Axios.get<{ title: string; formats: IYoutubeInfo[] }>(`/api/ytdl/info?link=${encodeURIComponent(props.link)}`).then(
            ({ data }) => {
                setFetching(false);
                setTitle(data.title);
                setInfos(data.formats);
            }
        );
        return () => console.log("Unmounted");
    }, []);

    if (isFetching) {
        return <Loading containerStyle={{ minHeight: 400 }} />;
    }

    const handleDownload = (info: IYoutubeInfo) => {
        const a = document.createElement("a");
        a.href = `/api/ytdl/download?link=${encodeURIComponent(props.link)}&quality=${info.itag}`;
        a.download = `${title}.${info.container}`;
        a.click();
    };

    return (
        <List>
            {infos.map((info) => (
                <ListItem>
                    {info.qualityLabel}
                    {' '}
                    {info.container}
                    {' '}
                    -
                    {' '}
                    <Button onClick={() => handleDownload(info)}>Download</Button>
                </ListItem>
            ))}
        </List>
    );
}

export default Youtube;
