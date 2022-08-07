import React, { useState, useEffect, useRef } from "react";
import { RouteComponentProps } from "react-router-dom";
import { useDispatch } from "react-redux";
import IconButton from "@material-ui/core/IconButton";
import IconShare from "@material-ui/icons/Share";
import IconDownload from "@material-ui/icons/CloudDownload";
import IconBack from "@material-ui/icons/ArrowBack";
import IconDelete from "@material-ui/icons/Delete";
import "./photo.scss";
import qs from "qs";
import { Dispatch } from "../../store";
import { Types } from "../../conversation/types";
import { MessageEvent } from "dto/lib/events";
import * as messageAction from "../message.action";
import { getSocket } from "../../socket";
import { Image } from "../../db/components/image";
import { useSelector } from "../../store/hooks";

const urlFilename = (url: string) => url.split("/").pop()!;

const urlFile = async (url: string, name: string) => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new File([blob], name, { type: blob.type });
};

interface IProps extends RouteComponentProps<{ conversation: string; photo: string }> {}

function Photo(props: IProps) {
    const photo = useRef<any>();
    const imageId = props.match.params.photo;
    const [path, setPath] = useState<string>("");
    const src = useRef<string>();
    const [sharing, setSharing] = useState(false);
    const [isFullscreen, setFullscreen] = useState(false);
    const [maxWidth, setMaxWidth] = useState(false);
    const dispatch = useDispatch<Dispatch>();
    useEffect(() => {
        const q = qs.parse(props.location.search.substring(1));
        setPath(q.path as string);
    }, [props.location.search]);

    const sharable = "share" in navigator;
    const handleBack = () => {
        props.history.goBack();
    };

    const handleFullscreen = async (e: any) => {
        try {
            await photo.current?.requestFullscreen();
            setFullscreen(!isFullscreen);
        } catch (err) {
            //
        }
    };

    const handleDownload = () => {
        const anchor = document.createElement("a");
        document.body.appendChild(anchor);
        anchor.href = src.current!;
        anchor.download = "image.png";
        anchor.download = path.split("/").pop()!;
        anchor.click();
        anchor.remove();
    };

    const handleDelete = () => {
        if (!confirm("Are you sure to delete?")) {
            return;
        }
        getSocket().emit(MessageEvent.DELETE, {
            _id: props.match.params.photo,
        });
        dispatch(messageAction.removeAll(props.match.params.conversation, [props.match.params.photo]));
        props.history.goBack();
    };

    const handleShare = async () => {
        if (!navigator.share) {
            return;
        }
        try {
            setSharing(true);
            const name = urlFilename(path);
            const file = await urlFile(path, name);
            setSharing(false);
            await navigator.share({
                title: name,
                files: [file],
            } as any);
        } catch (err: any) {
            alert(err.message);
        }
    };

    return (
        <div className="pages-photo" ref={photo}>
            {!isFullscreen && (
                <header className="photo-header">
                    <IconButton style={{ color: "#fff" }} onClick={handleBack}>
                        <IconBack />
                    </IconButton>
                </header>
            )}
            <div className="photo-container" style={maxWidth ? { display: "block" } : undefined}>
                <Image
                    onLoaded={(p) => (src.current = p)}
                    onDoubleClick={() => setMaxWidth(!maxWidth)}
                    alt="YACS"
                    onClick={handleFullscreen}
                    src={path}
                    style={!maxWidth ? { maxWidth: "100%", maxHeight: "100%" } : undefined}
                    imageId={imageId}
                />
            </div>
            {!isFullscreen && (
                <footer className="photo-footer">
                    {sharable && (
                        <IconButton disabled={sharing} onClick={handleShare} style={{ color: "#fff" }}>
                            <IconShare />
                        </IconButton>
                    )}
                    <IconButton style={{ color: "#fff" }} onClick={handleDownload}>
                        <IconDownload />
                    </IconButton>
                    <IconButton style={{ color: "#fff" }} onClick={handleDelete}>
                        <IconDelete />
                    </IconButton>
                </footer>
            )}
        </div>
    );
}

export default React.memo(Photo);
