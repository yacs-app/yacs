import React from "react";
import IconButton from "@material-ui/core/IconButton";
import ImageIcon from "@material-ui/icons/Image";
import { useDispatch } from "react-redux";
import * as conversationAction from "../../store/conversation/action";
import { IConversation } from "../../store/conversation/types";
import FileIcon from "@material-ui/icons/AttachFile";
import { Box } from "@material-ui/core";
interface IProps {
	conversation: IConversation;
}
export default (props: IProps) => {
	const dispatch = useDispatch();
	const handleFileUpload = async (e: any) => {
		dispatch(conversationAction.sendImage(props.conversation, e.target.files[0]))
	}
	const handleSendFile = async (e: any) => {
		dispatch(conversationAction.sendFile(props.conversation, e.target.files[0]))
	}
	
	return (
		<Box position="absolute" style={{ display: "inline-block", bottom: 10, left: 0}}>
			<IconButton size="small" component="label">
				<input onChange={handleSendFile} style={{display: "none"}} type="file" name="file" />
				<FileIcon />
			</IconButton>
			<IconButton size="small" component="label">
				<input onChange={handleFileUpload} style={{display: "none"}} accept="image/*" type="file" name="image" />
				<ImageIcon />
			</IconButton>
		</Box>
	)
}
