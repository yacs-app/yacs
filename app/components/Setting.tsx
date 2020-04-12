import React, { useEffect, useState } from "react";
import { IHeader } from "./App";
import { useStore, useDispatch } from "react-redux";
import { Switch, Card, CardHeader, CardContent, Input, Button, TextField, Snackbar } from "@material-ui/core";
import * as authAction from "../store/auth/action";

interface IProps {
	setHeader(header: IHeader): void;
}

const Profile = () => {
	const state = useStore().getState();
	const dispatch = useDispatch();
	const [ name, setName ] = useState(state.auth.user?.name);
	const [ message, setMessage ] = useState("");
	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		await dispatch(authAction.update({ name }));
		setMessage("Updated successfully")
	}
	return (
		<form onSubmit={handleSubmit}>
			<div>
				<TextField style={{width: '100%'}} type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
			</div>
			<div style={{textAlign: "right"}}>
				<Button type="submit">Save</Button>
			</div>
			<Snackbar message={message} open={Boolean(message)} onClose={() => setMessage("")} />
		</form>
	)
}

export default (props: IProps) => {
	useEffect(() => {
		props.setHeader({back: "/", content: <b>Setting</b>})
	}, []);
	const [ notify, setNotify ] = useState(false);
	return (
		<div style={{padding: 15}}>
			<Card>
				<CardHeader title="Profile" />
				<CardContent>
					<Profile />
				</CardContent>
			</Card>
			<br/>
			<Card>
				<CardHeader title="Notification" />
				<CardContent>
					<div style={{display: 'flex', justifyContent: "space-between"}}>	
					<span>Message</span>	
					 <Switch checked={notify} onChange={() => setNotify(!notify)} />
					 </div>
				</CardContent>
			</Card>
		</div>
	)
};
