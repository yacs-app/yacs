import classnames from "classnames";
import React, { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { Share as IconShare, Delete as IconDelete, ArrowBack as IconBack, CloudDownload as IconDownload } from "src/ui/icons";
import { IconButton } from "src/ui";
import type { Dispatch } from "../../store";
import { MessageEvent } from "@yacs/dto/events";
import { getSocket } from "../../socket";
import { Image } from "../../db/components/image";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { messageActions } from "../redux/message-slice";
import type { PhotoParams } from "src/route-params";

function urlFilename(url: string) {
  return url.split("/").pop()!;
}

async function urlFile(url: string, name: string) {
  const response = await fetch(url);
  const blob = await response.blob();
  return new File([blob], name, { type: blob.type });
}

function _Photo() {
  const params = useParams<PhotoParams>();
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
  function handleBack() {
    navigate(-1);
  }

  async function handleFullscreen() {
    try {
      await photo.current?.requestFullscreen();
      setFullscreen(!isFullscreen);
    } catch (err) {
      //
    }
  }

  function handleDownload() {
    const anchor = document.createElement("a");
    document.body.appendChild(anchor);
    anchor.href = src.current!;
    anchor.download = "image.png";
    anchor.download = path.split("/").pop()!;
    anchor.click();
    anchor.remove();
  }

  function handleDelete() {
    if (!confirm("Are you sure to delete?")) {
      return;
    }
    getSocket().emit(MessageEvent.DELETE, {
      _id: params.photo,
    });
    dispatch(messageActions.remove({ conversationId: params.conversation!, messages: new Set([params.photo!]) }));
    navigate(-1);
  }

  async function handleShare() {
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
  }

  return (
    <div className="absolute z-101 size-full bg-black text-white" ref={photo}>
      {!isFullscreen && (
        <header className="absolute inset-x-0 top-0 z-10 bg-black/50 p-1.25">
          <IconButton style={{ color: "#fff" }} onClick={handleBack}>
            <IconBack />
          </IconButton>
        </header>
      )}
      <div className={classnames("h-full overflow-auto", maxWidth ? "block" : "flex items-center justify-center")}>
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
        <footer className="absolute inset-x-0 bottom-0 z-10 bg-black/50 p-1.25 text-right">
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

export const Photo = React.memo(_Photo);
