import React, {useState} from "react";
import { IConversation } from "../../store/conversation/types";
import { Button, CircularProgress as Progress, TextField } from "@material-ui/core";
import { Alert, AlertTitle } from "@material-ui/lab";
import Axios from "axios";
import {useHistory} from "react-router-dom";
import {useDispatch} from "react-redux";

export default () => {
	const [ code, setCode ] = useState("");
	const [ isLoading, setLoading ] = useState(false);
	const [ error, setError ] = useState<string>(); 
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
			setError(err.response.data ?? err.message);
		}
		setLoading(false);
	}
	
	return (
		<div>
			<form onSubmit={handleAccept} style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
				<TextField
					label="Do you have invitation code ?"
					onChange={e => setCode(e.target.value)}
					value={code}
					style={{flex: 1}}
					placeholder="Enter your invitation code" />
				<Button type="submit" disabled={!code}>Accept &nbsp;{ isLoading && <Progress size={16} thickness={5} />}</Button>
			</form>
			{ error && <Alert style={{marginTop: 10}} onClose={() => setError("")} severity="error">{error}</Alert> }
			<p>
				Type <strong>Help</strong> to talk to the developer.
			</p>
		</div>
	)
}
