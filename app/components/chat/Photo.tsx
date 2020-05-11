import React, { useState, useEffect, useRef } from "react";
import { RouteComponentProps } from "react-router-dom";
import IconButton from "@material-ui/core/IconButton";
import IconShare from "@material-ui/icons/Share";
import IconDownlaod from "@material-ui/icons/CloudDownload";
import IconBack from "@material-ui/icons/ArrowBack";
import "./photo.scss";
import qs from "qs";

interface IProps extends RouteComponentProps {
    
}
function Photo (props: IProps) {
    const photo = useRef<any>();
    const [ path, setPath ] = useState<string>("");
    const [ isFullscreen, setFullscreen ] = useState(false);
    const sharable = !("share" in navigator);
    useEffect(() => {
        const q = qs.parse(props.location.search.substr(1));
        setPath(q.path);
    }, [props.location.search]);
    const handleBack = () => {
        props.history.goBack();
    }
    const handleFullscreen = async (e: any) => {
        try {
            if (isFullscreen) {
                await document.exitFullscreen();
            } else {
                await photo.current?.requestFullscreen();
            }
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

    const handleShare = () => {
        const title = path.split("/").pop()!;
        (navigator as any).share({
            title, url: (new URL(path, location.origin)).href
        });
    }

    return (
        <div className="pages-photo" ref={photo}>
            { !isFullscreen && <header className="photo-header">
                <IconButton style={{color: "#fff"}} onClick={handleBack}><IconBack /></IconButton>
            </header> }
            <img onClick={handleFullscreen} style={{maxWidth: "100%"}} src={path} />
            { !isFullscreen && <footer className="photo-footer">
            { sharable &&  <IconButton onClick={handleShare} style={{color: "#fff"}}><IconShare /></IconButton> }
                <IconButton style={{color: "#fff"}} onClick={handleDownload}><IconDownlaod /></IconButton>
            </footer> }
        </div>
    )
}

export default React.memo(Photo);
