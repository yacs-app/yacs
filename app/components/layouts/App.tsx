import React, { useState, useMemo, useEffect } from "react";
import { makeStyles } from '@material-ui/core/styles';
import AppBar from '@material-ui/core/AppBar';
import Toolbar from '@material-ui/core/Toolbar';
import Typography from '@material-ui/core/Typography';
import IconButton from '@material-ui/core/IconButton';
import MenuIcon from '@material-ui/icons/Menu';
import Badge from '@material-ui/core/Badge';
import Menu from '@material-ui/core/Menu';
import MenuItem from '@material-ui/core/MenuItem';
import NotificationsIcon from '@material-ui/icons/Notifications';
import { connect } from "react-redux";
import { AppState } from "../../store";
import {INotification} from "../../store/notification/types";
import ListItemText from "@material-ui/core/ListItemText"
import ListItemSecondaryAction from "@material-ui/core/ListItemSecondaryAction"
import CloseIcon from "@material-ui/icons/Close"
import * as notificationAction from "../../store/notification/action";
import { useHistory } from "react-router-dom";
import { Divider, ListItem } from "@material-ui/core";
import BackIcon from "@material-ui/icons/ArrowBack";
import Time from "../../libs/Time";
import "./app.scss";
const useStyles = makeStyles((theme) => ({
	root: {
	  flexGrow: 1,
	},
	menuButton: {
	  marginRight: theme.spacing(2),
	},
	title: {
	  flexGrow: 1,
	},
  }));
  
interface IProps {
	children: React.ReactNode;
	title?: string;
	notifications: INotification[],
	dispatch: any;
	header?: React.ReactNode;
	noControls?: boolean;
	root?: boolean;
	className?: string;
}

const handleNotification = (history: any, n: INotification) => {
	if (!n.uri) {
		return;
	}
	history.replace(n.uri);
}

const App = (props: IProps) => {
	const [ notifyEl, setNotifyEl ] = useState<any>(null);
	const [ className, setClassName ] = useState("app-enter");
	const history = useHistory();
	const classes = useStyles();
	const handleBack = () => {
		history.replace("/");
	}
	const btnAction = !props.noControls && (props.root ? <IconButton onClick={() => history.push("/setting")} edge="start" className={classes.menuButton} color="inherit" aria-label="menu">
	<MenuIcon />
		</IconButton> : <IconButton onClick={handleBack} edge="start" className={classes.menuButton} color="inherit" aria-label="menu">
			<BackIcon />
	</IconButton>);
	return (
		<section className="main">
			<AppBar position="static">
				<Toolbar>
					{ btnAction }
					{props.header ? <div className={classes.title}>{props.header}</div> : <Typography variant="h6" className={classes.title}>
					{props.title}
					</Typography>}
						<IconButton onClick={e => setNotifyEl(e.target)} color="inherit">
							<Badge badgeContent={props.notifications.length} color="secondary">
								<NotificationsIcon />
							</Badge>
						</IconButton>
				</Toolbar>
				{props.notifications.length > 0 && <Menu
					transformOrigin={{
						vertical: 'bottom',
						horizontal: 'right',
					}}
					anchorEl={notifyEl}
					keepMounted
					className="notification-menu"
					open={Boolean(notifyEl)}
					onClose={() =>setNotifyEl(null)}
					>
						{ props.notifications.map(n => (
							<div key={n.id}><ListItem button onClick={() => handleNotification(history, n)} >
								<ListItemText primary={n.title} secondary={renderNotificationContent(n)} />
								<ListItemSecondaryAction>
								<IconButton onClick={() => props.dispatch(notificationAction.remove(n))} edge="end" aria-label="Close">
									<CloseIcon />
								</IconButton>
								</ListItemSecondaryAction>
							</ListItem>
							<Divider />
							</div>
						)) }
					<MenuItem onClick={() => props.dispatch(notificationAction.clear())}>Clear</MenuItem>
				</Menu> }
			</AppBar>
			{props.children}
		</section>
	)
}

const renderNotificationContent = (n : INotification) => {
	return (
		<span>
			<span>{n.body}</span>
			<span style={{display: "block",textAlign: "right", fontWeight: "bold", color:"#666"}}><small><Time value={n.createdAt} /></small></span>
		</span>
	)
}
export default connect(
	({ notifications }: AppState,
) => ({ notifications }))(React.memo(App));
