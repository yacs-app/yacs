import type { ChangeEvent } from "react";
import type { IConversation } from "../../conversation/types";
import { useComposerHint } from "./hint";
import { sendFile } from "../../fileshare/fileshare.service";
import { Tooltip, IconButton } from "src/components/ui";
import { AttachFileRounded as FileIcon, ImageOutlined as ImageIcon } from "src/components/icons";
import { sendImage } from "../message-service";

interface IProps {
  conversation: IConversation;
}
export function FileUpload(props: IProps) {
  const hint = useComposerHint();
  function takeFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    return files;
  }
  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    for (const file of takeFiles(e)) {
      await sendImage(props.conversation, file);
    }
  }
  async function handleSendFile(e: ChangeEvent<HTMLInputElement>) {
    for (const file of takeFiles(e)) {
      await sendFile(props.conversation, file);
    }
  }

  return (
    <div className="flex shrink-0 items-center text-muted">
      <Tooltip {...hint}>
        <IconButton size="small" component="label" aria-label="Send a file" className="hover:text-primary!">
          <input multiple onChange={handleSendFile} className="hidden" type="file" name="file" />
          <FileIcon fontSize="small" className="rotate-45" />
        </IconButton>
      </Tooltip>
      <IconButton size="small" component="label" aria-label="Send an image" className="hover:text-primary!">
        <input multiple onChange={handleFileUpload} className="hidden" accept="image/*" type="file" name="image" />
        <ImageIcon fontSize="small" />
      </IconButton>
    </div>
  );
}
