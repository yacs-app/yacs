import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import styled from "@emotion/styled";
import SheetIcon from "../assets/microsoft-excel.svg?react";
import ExeIcon from "../assets/exe.svg?react";

import type { Receiver, Sender, TransferProgress } from "@yacs/webshare";
import { acceptFile, cancelFile, humanFileSize } from "../fileshare.service";
import type { IMessage } from "../../message/message-types";
import { MessageStatus } from "../../message/message-types";
import { Button, Box, LinearProgress as Progress, CircularProgress as Loader } from "src/ui";

import {
  FileCopyOutlined as FileIcon,
  Image as ImageIcon,
  PictureAsPdf as PDFICon,
  Archive as ArchiveIcon,
  Android as AndroidIcon,
  VideoLibrary as VideoIcon,
  Audiotrack as AudioIcon,
} from "src/ui/icons";

const styles = {
  icon: {
    fontSize: 50,
    fill: "teal",
  },
  description: {
    display: "flex",
    textAlign: "right",
    flexDirection: "column",
    justifyContent: "center",
    paddingLeft: 10,
    width: 180,
  },
  type: {
    color: "#666",
    fontSize: "0.9em",
  },
  progress: {
    position: "absolute",
    top: 0,
    left: 0,
  },
};

function cancellable(message: IMessage) {
  if (message.status !== MessageStatus.CANCELLED && message.status !== MessageStatus.COMPLETED) {
    return true;
  }
  return false;
}
function acceptable(message: IMessage) {
  return !message.isAuthor && message.status < MessageStatus.ACCEPTED && !message._error;
}

function renderIcon(mime: string) {
  const [category, type] = mime.split("/");

  switch (type) {
    case "pdf":
      // cspell:disable-next
      return <PDFICon style={styles.icon} />;
    case "vnd.ms-excel":
      return <SheetIcon style={styles.icon} />;
    case "vnd.android.package-archive":
      return <AndroidIcon style={styles.icon} />;
    case "vnd.rar":
      return <ArchiveIcon style={styles.icon} />;
    case "x-ms-dos-executable":
      return <ExeIcon style={styles.icon} />;
  }

  switch (category) {
    case "audio":
      return <AudioIcon style={styles.icon} />;
    case "video":
      return <VideoIcon style={styles.icon} />;
    case "image":
      return <ImageIcon style={styles.icon} />;
    default:
      return <FileIcon style={styles.icon} />;
  }
}

const ProgressContainer = styled.div`
  display: flex;
  align-items: center;
  padding: 5px 0;
  .MuiLinearProgress-root {
    flex: 1;
    margin-right: 5px;
  }
`;

interface IProps {
  message: IMessage;
}

export function ShareFile({ message }: IProps) {
  const [progress, transferRate] = useProgress(message.sender || message.receiver);
  const size = useMemo(() => humanFileSize(message.size ?? 0), []);
  const icon = useMemo(() => renderIcon(message.mime!), []);
  const dispatch = useDispatch();
  const [isAccepting, setAccepting] = useState(false);

  const isCancellable = useMemo(() => cancellable(message), [message.status, message._error]);
  const isAcceptable = useMemo(() => acceptable(message), [message.status]);

  async function handleAccept() {
    setAccepting(true);
    await dispatch(acceptFile(message) as any);
    setAccepting(false);
  }

  return (
    <div>
      <Box sx={{ display: "flex", flexDirection: "row", justifyContent: "space-between" }}>
        {icon}
        <div style={styles.description as any}>
          <div>
            <strong>{size}</strong>
          </div>
          <div style={styles.type}>{message.mime}</div>
        </div>
      </Box>
      {progress > 0 && progress < 100 && (
        <ProgressContainer>
          <Progress variant="determinate" value={progress} />
          <span>{progress} %</span>
          &nbsp;|&nbsp;
          <span>
            {humanFileSize(transferRate)}
            /s
          </span>
        </ProgressContainer>
      )}
      <div>{message.text}</div>
      <div style={{ textAlign: "right", marginTop: 5 }}>
        {isAcceptable && (
          <Button onClick={handleAccept} size="small" color="primary">
            Accept
            {isAccepting && <Loader style={{ marginLeft: 2 }} size={12} thickness={4} />}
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
