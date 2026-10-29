import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "src/store/hooks";
import SheetIcon from "../assets/microsoft-excel.svg?react";
import ExeIcon from "../assets/exe.svg?react";

import type { Receiver, Sender, TransferProgress } from "@yacs/webshare";
import { acceptFile, cancelFile, humanFileSize } from "../fileshare.service";
import type { IMessage } from "../../message/message-types";
import { MessageStatus } from "../../message/message-types";
import { Button, LinearProgress as Progress } from "src/components/ui";

import {
  FileCopyOutlined as FileIcon,
  Image as ImageIcon,
  PictureAsPdf as PDFICon,
  Archive as ArchiveIcon,
  Android as AndroidIcon,
  VideoLibrary as VideoIcon,
  Audiotrack as AudioIcon,
} from "src/components/icons";

const iconClassName = "size-12.5! shrink-0 fill-primary";

function cancellable(message: IMessage) {
  if (message.status !== MessageStatus.CANCELLED && message.status !== MessageStatus.COMPLETED) {
    return true;
  }
  return false;
}
function acceptable(message: IMessage) {
  return !message.isAuthor && message.status < MessageStatus.ACCEPTED && !message._error;
}

function renderIcon(mime = "") {
  const [category, type] = mime.split("/");

  switch (type) {
    case "pdf":
      // cspell:disable-next
      return <PDFICon className={iconClassName} />;
    case "vnd.ms-excel":
      return <SheetIcon className={iconClassName} />;
    case "vnd.android.package-archive":
      return <AndroidIcon className={iconClassName} />;
    case "vnd.rar":
      return <ArchiveIcon className={iconClassName} />;
    case "x-ms-dos-executable":
      return <ExeIcon className={iconClassName} />;
  }

  switch (category) {
    case "audio":
      return <AudioIcon className={iconClassName} />;
    case "video":
      return <VideoIcon className={iconClassName} />;
    case "image":
      return <ImageIcon className={iconClassName} />;
    default:
      return <FileIcon className={iconClassName} />;
  }
}

interface IProps {
  message: IMessage;
}

export function ShareFile({ message }: IProps) {
  const [progress, transferRate] = useProgress(message.sender || message.receiver);
  const size = useMemo(() => humanFileSize(message.size ?? 0), [message.size]);
  const icon = useMemo(() => renderIcon(message.mime), [message.mime]);
  const dispatch = useDispatch();
  const [isAccepting, setAccepting] = useState(false);

  const isCancellable = useMemo(() => cancellable(message), [message.status, message._error]);
  const isAcceptable = useMemo(() => acceptable(message), [message.status, message._error, message.isAuthor]);

  async function handleAccept() {
    setAccepting(true);
    await dispatch(acceptFile(message));
    setAccepting(false);
  }

  return (
    <div>
      <div className="flex justify-between">
        {icon}
        <div className="flex w-45 flex-col justify-center pl-2.5 text-right">
          <strong>{size}</strong>
          <div className="text-[0.9em] text-muted">{message.mime}</div>
        </div>
      </div>
      {progress > 0 && progress < 100 && (
        <div className="flex items-center gap-1 py-1.25">
          <Progress variant="determinate" value={progress} className="mr-1 flex-1" />
          <span>{progress} %</span>
          &nbsp;|&nbsp;
          <span>
            {humanFileSize(transferRate)}
            /s
          </span>
        </div>
      )}
      <div>{message.text}</div>
      <div className="mt-1.25 text-right">
        {isAcceptable && (
          <Button onClick={handleAccept} size="small" color="primary" loading={isAccepting}>
            Accept
          </Button>
        )}
        {isCancellable && (
          <Button size="small" color="secondary" onClick={() => cancelFile(message)}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

function useProgress(transfer?: Sender | Receiver) {
  const [progress, setProgress] = useState(0);
  const [transferRate, setTransferRate] = useState(0);
  useEffect(() => {
    if (!transfer) {
      return;
    }
    const controller = new AbortController();
    const target = transfer as EventTarget;
    target.addEventListener(
      "progress",
      (event) => {
        const { file, bytes } = (event as CustomEvent<TransferProgress<Pick<File, "size">>>).detail;
        setProgress(Math.ceil((bytes * 100) / file.size));
      },
      { signal: controller.signal },
    );
    target.addEventListener("transferrate", (event) => setTransferRate((event as CustomEvent<number>).detail), {
      signal: controller.signal,
    });
    return () => controller.abort();
  }, [transfer]);
  return [progress, transferRate];
}
