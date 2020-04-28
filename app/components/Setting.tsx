import React, { useEffect, useState } from "react";
import { useDispatch, connect } from "react-redux";
import { Card, CardHeader, CircularProgress, CardContent, Button, TextField, Snackbar } from "@material-ui/core";
import * as authAction from "../store/auth/action";
import { IUser } from "../store/user/types";
import { AppState } from "../store";
import App from "./layouts/App";
import AppInstall from "./AppInstall";
import Notifications from "./setting/Notifications";
import AcceptCode from "./setting/AcceptCode";


const Profile = (props: {user?:IUser}) => {
	const [ name, setName ] = useState(props.user?.name);
	useEffect(() => {
		setName(props.user?.name!);
	}, [ props.user ]);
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
				<TextField label="Your name" style={{width: '100%'}} type="text" placeholder="Enter your name" value={name ?? ""} onChange={e => setName(e.target.value)} />
			</div>
			<div style={{textAlign: "right"}}>
				<Button type="submit">Save</Button>
			</div>
			<Snackbar message={message} open={Boolean(message)} onClose={() => setMessage("")} />
		</form>
	)
}

interface IProps {
	user?: IUser;
}

const Setting = (props: IProps) => {
	return (
		<>
			<AppInstall />
			<br />
			<Card>
				<CardHeader title="Profile" />
				<CardContent>
					<Profile user={props.user} />
				</CardContent>
			</Card>
			<br />
			<Card>
				<CardContent>
					<AcceptCode />
				</CardContent>
			</Card>
			<br/>
			<Card>
				<CardHeader title="Notification" />
				<CardContent>
					<Notifications />
				</CardContent>
			</Card>
		</>
	)
};

export const SettingScreen = connect((state: AppState) => ({
	user: state.auth.user
}))(Setting);

export default (props: any) => {
	const [ updating, setUpdating ] = useState(false);
	const handleUpdate = async () => {
		if (updating) {return;}
		setUpdating(true);
		const r = await navigator.serviceWorker.getRegistration();
		await r?.update();
		location.reload();
	}
	return <App title="Setting">
	<div style={{flex: "1 1 auto", overflow:"auto", padding: 15}}>
		<SettingScreen />
		<br />	
		<Button onClick={handleUpdate}>Update &nbsp;{updating && <CircularProgress size={14} />}</Button>	
	</div>
</App>
} 