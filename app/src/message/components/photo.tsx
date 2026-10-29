import React, { useState, useRef } from "react";
import Dialog from "@mui/material/Dialog";
import { useDispatch } from "src/store/hooks";
import {
  Share as IconShare,
  Delete as IconDelete,
  Close as IconClose,
  CloudDownload as IconDownload,
  Fullscreen as IconFullscreen,
  FullscreenExit as IconFullscreenExit,
} from "src/components/icons";
import { IconButton, Image, cn } from "src/components/ui";
import { MessageEvent } from "@yacs/dto/events";
import { getSocket } from "../../socket";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { messageActions } from "../redux/message-slice";
import type { PhotoParams } from "src/route-params";
import type { IMessage } from "../message-types";
import { useScreen } from "src/hooks";

function urlFilename(url: string) {
  return url.split("/").pop()?.split("?")[0] || "photo.jpg";
}

async function urlFile(url: string, name: string) {
  const response = await fetch(url);
  const blob = await response.blob();
  return new File([blob], name, { type: blob.type });
}

export interface PhotoModalProps {
  open: boolean;
  onClose(): void;
  message?: IMessage;
  path?: string | File;
  imageId?: string;
  conversationId?: string;
}

export function PhotoModal({
  open,
  onClose,
  message,
  path: propPath,
  imageId: propImageId,
  conversationId: propConversationId,
}: PhotoModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  const [isFullscreen, setFullscreen] = useState(false);
  const [maxWidth, setMaxWidth] = useState(false);
  const dispatch = useDispatch();
  const isPhone = useScreen("mobile");

  const rawSrc = message?.file ?? propPath;
  const imageId = message?._id ?? message?.key ?? propImageId;
  const conversationId = message?.conversationId ?? propConversationId;

  const isAuthor = message ? message.isAuthor : true;
  const sharable = typeof navigator !== "undefined" && "share" in navigator;

  const filename =
    typeof rawSrc === "string"
      ? urlFilename(rawSrc)
      : (rawSrc as File)?.name || "photo.jpg";

  async function handleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
        setFullscreen(true);
      } else {
        await document.exitFullscreen();
        setFullscreen(false);
      }
    } catch {
      // ignore fullscreen failure
    }
  }

  async function handleDownload() {
    if (!rawSrc) return;
    if (rawSrc instanceof File) {
      const url = URL.createObjectURL(rawSrc);
      const a = document.createElement("a");
      a.href = url;
      a.download = rawSrc.name || "photo.jpg";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return;
    }

    if (typeof rawSrc === "string") {
      try {
        const response = await fetch(rawSrc);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } catch {
        const a = document.createElement("a");
        a.href = rawSrc;
        a.download = filename;
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    }
  }

  function handleDelete() {
    if (!confirm("Are you sure you want to delete this photo?")) {
      return;
    }
    if (imageId) {
      getSocket().emit(MessageEvent.DELETE, {
        _id: imageId,
      });
      if (conversationId) {
        dispatch(messageActions.remove({ conversationId, messages: new Set([imageId]) }));
      }
    }
    onClose();
  }

  async function handleShare() {
    if (!navigator.share || !rawSrc) return;
    try {
      setSharing(true);
      let file: File;
      if (rawSrc instanceof File) {
        file = rawSrc;
      } else if (typeof rawSrc === "string") {
        file = await urlFile(rawSrc, filename);
      } else {
        setSharing(false);
        return;
      }
      setSharing(false);
      await navigator.share({
        title: filename,
        files: [file],
      } as any);
    } catch (err: any) {
      setSharing(false);
      if (err.name !== "AbortError") {
        alert(err.message);
      }
    }
  }

  return (
    <Dialog
      fullScreen={isPhone}
      open={open}
      onClose={onClose}
      maxWidth={false}
      slotProps={{
        backdrop: {
          className: "bg-black/50! backdrop-blur-sm",
        },
        paper: {
          className: cn(
            "bg-black/75! backdrop-blur-md text-white flex flex-col justify-between overflow-hidden shadow-2xl select-none",
            isPhone
              ? "m-0! size-full max-w-full! max-h-full! rounded-none! border-0"
              : "m-4! size-[calc(100%-32px)] max-w-[calc(100vw-32px)]! max-h-[calc(100vh-32px)]! rounded-2xl! border border-white/10",
          ),
          style: {
            backgroundColor: "rgba(0, 0, 0, 0.75)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          },
        },
      }}
    >
      <div ref={containerRef} className="relative flex size-full flex-col justify-between">
        {/* Top Header */}
        <header className="z-10 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent p-4">
          <div className="flex items-center gap-3">
            <IconButton
              onClick={onClose}
              aria-label="Close photo"
              className="text-white! hover:bg-white/10!"
            >
              <IconClose />
            </IconButton>
            <div className="text-sm font-medium text-white/90 truncate max-w-xs md:max-w-md">
              {filename}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <IconButton
              onClick={handleFullscreen}
              aria-label="Toggle fullscreen"
              className="text-white! hover:bg-white/10!"
            >
              {isFullscreen ? <IconFullscreenExit /> : <IconFullscreen />}
            </IconButton>
          </div>
        </header>

        {/* Center Image Viewer */}
        <div
          className={cn(
            "flex-1 overflow-auto p-4",
            maxWidth ? "block" : "flex items-center justify-center"
          )}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            setMaxWidth(!maxWidth);
          }}
        >
          <Image
            src={rawSrc}
            alt={filename}
            className={cn(
              "object-contain transition-all duration-200 cursor-pointer",
              maxWidth ? "w-full h-auto" : "max-h-[82vh] max-w-[92vw]"
            )}
          />
        </div>

        {/* Bottom Actions Toolbar */}
        <footer className="z-10 flex items-center justify-end gap-2 bg-gradient-to-t from-black/80 to-transparent p-4">
          {sharable && (
            <IconButton
              disabled={sharing}
              onClick={handleShare}
              aria-label="Share photo"
              className="text-white! hover:bg-white/10!"
            >
              <IconShare />
            </IconButton>
          )}
          <IconButton
            onClick={handleDownload}
            aria-label="Download photo"
            className="text-white! hover:bg-white/10!"
          >
            <IconDownload />
          </IconButton>
          {isAuthor && imageId && (
            <IconButton
              onClick={handleDelete}
              aria-label="Delete photo"
              className="text-red-400! hover:bg-red-500/20!"
            >
              <IconDelete />
            </IconButton>
          )}
        </footer>
      </div>
    </Dialog>
  );
}

function _Photo() {
  const params = useParams<PhotoParams>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const path = searchParams.get("path") || "";

  return (
    <PhotoModal
      open={true}
      onClose={() => navigate(-1)}
      path={path}
      imageId={params.photo}
      conversationId={params.conversation}
    />
  );
}

export const Photo = React.memo(_Photo);
