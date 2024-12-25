import React, { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { Share as IconShare, Delete as IconDelete, ArrowBack as IconBack, CloudDownload as IconDownload } from "ui/icons";
import { IconButton } from "ui";
import "./photo.scss";
import type { Dispatch } from "../../store";
import { MessageEvent } from "dto/events";
import * as messageAction from "../message.action";
import { getSocket } from "../../socket";
import { Image } from "../../db/components/image";
import { useNavigate, useParams, useSearchParams } from "react-router";

const urlFilename = (url: string) => url.split("/").pop()!;

const urlFile = async (url: string, name: string) => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new File([blob], name, { type: blob.type });
};

function Photo() {
    const params = useParams<{ conversation: string; photo: string }>();
    const [searchParams] = useSearchParams();
    const photo = useRef<any>(null);
    const imageId = params.photo!;
    const [path, setPath] = useState<string>("");
    const src = useRef<string>(null);
    const [sharing, setSharing] = useState(false);
    const [isFullscreen, setFullscreen] = useState(false);
    const [maxWidth, setMaxWidth] = useState(false);
    const navigate = useNavigate();

    const dispatch = useDispatch<Dispatch>();
    useEffect(() => {
        setPath(searchParams.get("path")!);
    }, [searchParams]);

    const sharable = "share" in navigator;
    const handleBack = () => {
        navigate(-1);
    };

    const handleFullscreen = async () => {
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
            _id: params.photo,
        });
        dispatch(messageAction.removeAll(params.conversation!, [params.photo!]));
        navigate(-1);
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
