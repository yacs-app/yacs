import { useDispatch } from "react-redux";
import type { IConversation } from "../../conversation/types";
import { useComposerHint } from "./hint";
import { sendFile } from "../../fileshare/fileshare.service";
import { Tooltip, IconButton, Box } from "@yacs/ui";
import { AttachFile as FileIcon, Image as ImageIcon } from "@yacs/ui/icons";
import { sendImage } from "../message.service";

interface IProps {
  conversation: IConversation;
}
export default function FileUpload(props: IProps) {
  const dispatch = useDispatch();
  const hint = useComposerHint();
  const handleFileUpload = async (e: any) => {
    for (const file of e.target.files) {
      await sendImage(props.conversation, file);
    }
  };
  const handleSendFile = async (e: any) => {
    for (const file of e.target.files) {
      dispatch(sendFile(props.conversation, file) as any);
    }
  };

  return (
    <Box position="absolute" style={{ display: "inline-block", bottom: 10, left: 7 }}>
      <Tooltip {...hint}>
        <IconButton size="small" component="label">
          <input multiple onChange={handleSendFile} style={{ display: "none" }} type="file" name="file" />
          <FileIcon />
        </IconButton>
      </Tooltip>
      <IconButton size="small" component="label">
        <input multiple onChange={handleFileUpload} style={{ display: "none" }} accept="image/*" type="file" name="image" />
        <ImageIcon />
      </IconButton>
    </Box>
  );
}
