import React, { useState, useEffect, useRef } from "react";
import { RouteComponentProps } from "react-router-dom";
import IconButton from "@material-ui/core/IconButton";
import IconShare from "@material-ui/icons/Share";
import IconDownlaod from "@material-ui/icons/CloudDownload";
import IconBack from "@material-ui/icons/ArrowBack";
import IconDelete from "@material-ui/icons/Delete";
import "./photo.scss";
import qs from "qs";

const urlFilename = (url: string) => url.split('/').pop()!;

const filenameExtension = (name: string) => name.split(".").pop()!;

const urlFile = async (url: string, name: string) => {
    const response = await fetch(url);
    const ext = filenameExtension(name);
    const buffer = await response.arrayBuffer();
    return new File([ buffer ], name, {type: `image/${ext}`});
}

interface IProps extends RouteComponentProps {
}

function Photo (props: IProps) {
    const photo = useRef<any>();
    const [ path, setPath ] = useState<string>("");
    const [ isFullscreen, setFullscreen ] = useState(false);
    const [ maxWidth, setMaxWidth ] = useState(false);
    console.log({maxWidth});
    const sharable = ("share" in navigator);
    useEffect(() => {
        const q = qs.parse(props.location.search.substr(1));
        setPath(q.path);
    }, [props.location.search]);
    const handleBack = () => {
        props.history.goBack();
    }
    const handleFullscreen = async (e: any) => {
        try {
            await photo.current?.requestFullscreen();
            setFullscreen(!isFullscreen)
        } catch(err) {
            // 
        }
    }

    const handleDownload = () => {
        const anchor = document.createElement("a");
        document.body.appendChild(anchor);
        anchor.href = path;
        anchor.download = path.split("/").pop()!;
        anchor.click();
        anchor.remove();
    }
    const handleDelete = () => {
        if (!confirm("Are you sure to delete?")) {
            return;
        }
    }
    const handleShare = async () => {
        const name = urlFilename(path);
        const file = await urlFile(path, name);
        if (navigator.share) {
            navigator.share({
                title: name,
                files: [ file ]
            });
        }
    }

    return (
        <div className="pages-photo" ref={photo}>
            { !isFullscreen && <header className="photo-header">
                <IconButton style={{color: "#fff"}} onClick={handleBack}><IconBack /></IconButton>
            </header> }
            <div className="photo-container" style={maxWidth ? {display: "block"} : undefined}>
            <img
                onDoubleClick={() => setMaxWidth(!maxWidth)}
                onClick={handleFullscreen}
                style={ !maxWidth ? { maxWidth: "100%", maxHeight: "100%" } : undefined }
                src={path}
            />
            </div>
            { !isFullscreen && <footer className="photo-footer">
            { sharable && <IconButton onClick={handleShare} style={{color: "#fff"}}><IconShare /></IconButton> }
            <IconButton style={{color: "#fff"}} onClick={handleDownload}><IconDownlaod /></IconButton>
            <IconButton style={{color: "#fff"}} onClick={handleDelete}><IconDelete /></IconButton>
            </footer> }
        </div>
    )
}

export default React.memo(Photo);
