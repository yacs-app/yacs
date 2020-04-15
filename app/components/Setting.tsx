import React, { useEffect, useState } from "react";
import { IHeader } from "./App";
import { useStore, useDispatch } from "react-redux";
import { Switch, Card, CardHeader, CardContent, Input, Button, TextField, Snackbar } from "@material-ui/core";
import * as authAction from "../store/auth/action";
import { IUser, INotificationSetting } from "../store/user/types";
import styled from "styled-components";
import Axios from "axios";
interface IProps {
	setHeader(header: IHeader): void;
}

const Profile = (props: {user?:IUser}) => {
	const [ name, setName ] = useState(props.user?.name);
	const [ message, setMessage ] = useState("");
	const dispatch = useDispatch();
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

const Row = styled.div`
	display: flex;
	justify-content: space-between;
	border-bottom: 1px solid #CCC;
	padding: 15px 0;
	small {
		color: #666;
	}
`;

const Notifications = (props: {user?: IUser}) => {
	const [nSetting, setNSetting] = useState(props.user?.notificationSetting);
	console.log(nSetting);
	const handleUpdate = async (setting: any) => {
		setNSetting({...nSetting, ...setting});
		await Axios.post("/api/profile/notifications/setting", setting); 
	}
	
	return (
		<div>	
			<Row>
				<div>
					<strong>Message</strong>
					<div><small>When new message received</small></div>
				</div>
				<Switch checked={nSetting?.message} onChange={() => handleUpdate({message: !nSetting?.message})} />
			</Row>
			<Row >	
				<div>
					<strong>Accept</strong>	
					<div><small>When your conversation request has been accepted</small></div>
				</div>	
				<Switch checked={nSetting?.accept} onChange={() => handleUpdate({accept: !nSetting?.accept})} />
			</Row>
			<Row>	
				<div>
					<strong>Online</strong>
					<div>
						<small>When connection is online</small>
					</div>
				</div>
				<Switch checked={nSetting?.online} onChange={() => handleUpdate({online: !nSetting?.online})} />
			</Row>
		</div>
	)
}

export default (props: IProps) => {
	const user = useStore().getState().auth.user;
	useEffect(() => {
		props.setHeader({back: "/", content: <b>Setting</b>})
	}, []);
	const [ notify, setNotify ] = useState(false);
	return (
		<div style={{padding: 15}}>
			<Card>
				<CardHeader title="Profile" />
				<CardContent>
					<Profile user={user} />
				</CardContent>
			</Card>
			<br/>
			<Card>
				<CardHeader title="Notification" />
				<CardContent>
					<Notifications user={user} />
				</CardContent>
			</Card>
		</div>
	)
};
