import React from "react";
import IconButton from "@material-ui/core/IconButton";
import ImageIcon from "@material-ui/icons/Image";
import { useDispatch } from "react-redux";
import * as conversationAction from "../../store/conversation/action";
import { IConversation } from "../../store/conversation/types";
interface IProps {
	conversation: IConversation;
}
export default (props: IProps) => {
	const dispatch = useDispatch();
	const handleFileUpload = async (e: any) => {
		dispatch(conversationAction.sendFile(props.conversation, e.target.files[0]))
	}
	
	return (
		<IconButton style={{ display: "inline-block",position:"absolute",bottom: 0, left: 0}} component="label">
			<input onChange={handleFileUpload} style={{display: "none"}} accept="image/*" type="file" name="file" />
			<ImageIcon />
		</IconButton>
	)
}
