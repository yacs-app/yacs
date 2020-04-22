import React, {useState} from "react";
import { IConversation } from "../../store/conversation/types";
import { Button, CircularProgress as Progress, TextField } from "@material-ui/core";
import Axios from "axios";
import {useHistory} from "react-router-dom";
import {useDispatch} from "react-redux";

export default () => {
	const [ code, setCode ] = useState("");
	const [ isLoading, setLoading ] = useState(false);
	const history = useHistory();
	const dispatch = useDispatch();
	const handleAccept = async (e: any) => {
		e.preventDefault();
		if (isLoading) {
			return;
		}
		setLoading(true);
		try {
			const { data } = await Axios.post<IConversation>("/api/conversations/accept", { code });
			history.push(`/${data._id}`);
		} catch(err) {
			alert(err.response.data ?? err.message);
		}
		setLoading(false);
	}
	
	return (
		<form onSubmit={handleAccept} style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
			<TextField
				label="Do you have invitation code ?"
				onChange={e => setCode(e.target.value)}
				value={code}
				style={{flex: 1}}
				placeholder="Enter your invitation code" />
			<Button type="submit" disabled={!code}>Accept &nbsp;{ isLoading && <Progress size={16} thickness={5} />}</Button>
		</form>
	)
}
