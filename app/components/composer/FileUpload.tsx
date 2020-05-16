import React from "react";
import IconButton from "@material-ui/core/IconButton";
import ImageIcon from "@material-ui/icons/Image";
import { useDispatch } from "react-redux";
import * as messageAction from "../../store/message/action";
import { IConversation } from "../../store/conversation/types";
import FileIcon from "@material-ui/icons/AttachFile";
import Box from "@material-ui/core/Box";
import Tooltip from "@material-ui/core/Tooltip";
import { useComposerHint } from "../chat/hint";
interface IProps {
	conversation: IConversation;
}
export default (props: IProps) => {
	const dispatch = useDispatch();
	const hint = useComposerHint();
	const handleFileUpload = async (e: any) => {
		dispatch(messageAction.sendImage(props.conversation, e.target.files[0]))
	}
	const handleSendFile = async (e: any) => {
		dispatch(messageAction.sendFile(props.conversation, e.target.files[0]))
	}
	
	return (
		<Box position="absolute" style={{ display: "inline-block", bottom: 10, left: 7}}>
			<Tooltip {...hint}>
			<IconButton size="small" component="label">
				<input onChange={handleSendFile} style={{display: "none"}} type="file" name="file" />
				<FileIcon />
			</IconButton>
			</Tooltip>
			<IconButton size="small" component="label">
				<input onChange={handleFileUpload} style={{display: "none"}} accept="image/*" type="file" name="image" />
				<ImageIcon />
			</IconButton>
		</Box>
	)
}
