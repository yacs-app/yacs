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
import { socket } from "../../socket";
import { Dispatch } from "../../store";
import { Types } from "../../store/conversation/types";

const urlFilename = (url: string) => url.split("/").pop()!;

const urlFile = async (url: string, name: string) => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new File([blob], name, { type: blob.type });
};

interface IProps
    extends RouteComponentProps<{ conversation: string; photo: string }> {}

function Photo(props: IProps) {
    const photo = useRef<any>();
    const [path, setPath] = useState<string>("");
    const [sharing, setSharing] = useState(false);
    const [isFullscreen, setFullscreen] = useState(false);
    const [maxWidth, setMaxWidth] = useState(false);
    const dispatch = useDispatch<Dispatch>();
    const sharable = "share" in navigator;
    useEffect(() => {
        const q = qs.parse(props.location.search.substr(1));
        setPath(q.path as string);
    }, [props.location.search]);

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
        anchor.href = path;
        anchor.download = path.split("/").pop()!;
        anchor.click();
        anchor.remove();
    };

    const handleDelete = () => {
        if (!confirm("Are you sure to delete?")) {
            return;
        }
        socket.emit("delete message", {
            _id: props.match.params.photo,
        });
        dispatch({
            type: Types.REMOVE_MESSAGES,
            conversationId: props.match.params.conversation,
            payload: [props.match.params.photo],
        });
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
        } catch (err) {
            // alert(err.message);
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
            <div
                className="photo-container"
                style={maxWidth ? { display: "block" } : undefined}
            >
                {/* eslint-disable jsx-a11y/click-events-have-key-events,
                    jsx-a11y/no-noninteractive-element-interactions */}
                <img
                    onDoubleClick={(e) => setMaxWidth(!maxWidth)}
                    alt="YACS"
                    onClick={handleFullscreen}
                    style={
                        !maxWidth
                            ? { maxWidth: "100%", maxHeight: "100%" }
                            : undefined
                    }
                    src={path}
                />
            </div>
            {!isFullscreen && (
                <footer className="photo-footer">
                    {sharable && (
                        <IconButton
                            disabled={sharing}
                            onClick={handleShare}
                            style={{ color: "#fff" }}
                        >
                            <IconShare />
                        </IconButton>
                    )}
                    <IconButton
                        style={{ color: "#fff" }}
                        onClick={handleDownload}
                    >
                        <IconDownload />
                    </IconButton>
                    <IconButton
                        style={{ color: "#fff" }}
                        onClick={handleDelete}
                    >
                        <IconDelete />
                    </IconButton>
                </footer>
            )}
        </div>
    );
}

export default React.memo(Photo);
