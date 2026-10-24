import { useDispatch } from "react-redux";
import type { IConversation } from "../../conversation/types";
import { useComposerHint } from "./hint";
import { sendFile } from "../../fileshare/fileshare.service";
import { Tooltip, IconButton } from "src/ui";
import { AttachFileRounded as FileIcon, ImageOutlined as ImageIcon } from "src/ui/icons";
import { sendImage } from "../message-service";

interface IProps {
  conversation: IConversation;
}
export function FileUpload(props: IProps) {
  const dispatch = useDispatch();
  const hint = useComposerHint();
  async function handleFileUpload(e: any) {
    for (const file of e.target.files) {
      await sendImage(props.conversation, file);
    }
  }
  async function handleSendFile(e: any) {
    for (const file of e.target.files) {
      dispatch(sendFile(props.conversation, file) as any);
    }
  }

  return (
    <div className="flex shrink-0 items-center text-muted">
      <Tooltip {...hint}>
        <IconButton size="small" component="label" aria-label="Send a file" className="hover:!text-primary">
          <input multiple onChange={handleSendFile} className="hidden" type="file" name="file" />
          <FileIcon fontSize="small" className="rotate-45" />
        </IconButton>
      </Tooltip>
      <IconButton size="small" component="label" aria-label="Send an image" className="hover:!text-primary">
        <input multiple onChange={handleFileUpload} className="hidden" accept="image/*" type="file" name="image" />
        <ImageIcon fontSize="small" />
      </IconButton>
    </div>
  );
}
