import React, { useEffect, useState } from "react";
import { IHeader } from "./App";
import { Switch, Card, CardHeader, CardContent, Input, Button, TextField } from "@material-ui/core";

interface IProps {
	setHeader(header: IHeader): void;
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
					<TextField type="text" placeholder="Name" />
					<Button>Save</Button>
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
