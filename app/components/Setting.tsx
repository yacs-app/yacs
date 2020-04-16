import React, { useEffect, useState } from "react";
import { IHeader } from "./App";
import { useDispatch, connect } from "react-redux";
import { Switch, Card, CardHeader, CardContent, Button, TextField, Snackbar } from "@material-ui/core";
import * as authAction from "../store/auth/action";
import { IUser } from "../store/user/types";
import styled from "styled-components";
import { AppState } from "../store";
import Alert from "@material-ui/lab/Alert";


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
	const nSetting = props.user?.notificationSetting;
	const dispatch = useDispatch();
	const handleUpdate = async (setting: any) => {
		dispatch(authAction.updateNotificationSetting(setting, {...nSetting, ...setting}));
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

interface IProps {
	setHeader(header: IHeader): void;
	user?: IUser;
}
let deferredPrompt: any;
window.addEventListener("beforeinstallprompt", (e) => {
	deferredPrompt = e;
});

const AppInstall = () => {
	const handleInstall = () => {
		deferredPrompt.prompt()
	}
	if (!deferredPrompt) {
		return null;
	}
	console.log(deferredPrompt.platforms);
	return (
		<Alert action={<Button onClick={handleInstall}>Install</Button>}>
			You can install it, don't worry we won't consume your bandwidth.
		</Alert>
	)
}

const Setting = (props: IProps) => {
	useEffect(() => {
		props.setHeader({back: "/", content: <b>Setting</b>})
	}, []);
	return (
		<div style={{padding: 15}}>
			<AppInstall />
			<br />
			<Card>
				<CardHeader title="Profile" />
				<CardContent>
					<Profile user={props.user} />
				</CardContent>
			</Card>
			<br/>
			<Card>
				<CardHeader title="Notification" />
				<CardContent>
					<Notifications user={props.user} />
				</CardContent>
			</Card>
		</div>
	)
};

export default connect((state: AppState) => ({
	user: state.auth.user
}))(Setting);