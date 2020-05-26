import React, {useState, useRef} from "react";
import { useDispatch } from "react-redux";
import { IConversation, UPDATE } from "../../store/conversation/types";
import IconButton from "@material-ui/core/IconButton";
import CircularProgress from "@material-ui/core/CircularProgress";
import ExpandMoreIcon from "@material-ui/icons/ExpandMore";

import ShareIcon from "@material-ui/icons/Share";
import CopyIcon from "@material-ui/icons/FileCopy";
import documentCopy from "../../libs/documentCopy";
import Axios from "axios";
import Button from "@material-ui/core/Button";
import TextField from "@material-ui/core/TextField";
import ExpansionPanel from "@material-ui/core/ExpansionPanel";
import ExpansionPanelSummary from "@material-ui/core/ExpansionPanelSummary";
import ExpansionPanelDetails from "@material-ui/core/ExpansionPanelDetails";
import Typography from "@material-ui/core/Typography";

import { Center } from "../Loading";
import Alert from "@material-ui/lab/Alert";
import styled from "styled-components";
import Switch from "@material-ui/core/Switch";
import { Dispatch } from "../../store";

interface IProps {
	conversation: IConversation;
}

const AssignCode = (props: IProps) => {
	const [ code, setCode ] = useState("");
	const [ loading, setLoading ] = useState(false);
	const [ success, setSuccess ] = useState<false | string>(false);
	const [ error, setError ] = useState<false | string>(false);
	const handleSave = async (e: any) => {
		e.preventDefault();
		if (!code) {
			return;
		}
		if (loading) {
			return;
		}
		setLoading(true);
		setSuccess(false);
		setError(false);
		try {
			await Axios.put(`/api/conversations/${props.conversation._id}`, {code});
			setSuccess(code);
		} catch(err) {
			setError(err.response?.data ?? err.message);
		}
		setLoading(false);
	}
	return (
		<div style={{flex: 1}}>
			<form style={{display: "flex", justifyContent:"space-between"}} onSubmit={handleSave}>
				<TextField
					label="Set your invitation code"
					value={code}
					onChange={e => setCode(e.target.value)}
					style={{flex: 1}} name="code"
				/>
				<Button type="submit" disabled={!code}>Save &nbsp;{ loading && <CircularProgress size={16} thickness={4} /> }</Button>
			</form>
			<br	/>
			{ success && (
				<Alert severity="success">Share your invitation code <strong>{success}</strong> with your friend / stranger to connect</Alert>
			) }
			{ error && (
				<Alert severity="error">
					{error}
				</Alert>
			) }
		</div>
	)	
}

const Code = styled.div`
	padding-left: 10px;
	border: 1px solid #cacaca;
	background: #fafafa;
	border-radius: 3px;
	display: flex;
	align-items: center;
	word-break: break-word;
	span: {
		flex: 1;
	}
`

const ShareCode = (props: IProps) => {
	const [copied, setCopied] = useState(false);
	const urlContainer = useRef<HTMLElement>(null);
    const url = document.location.href;
    const handleCopy = (e: any) => {
        if (!urlContainer.current || !documentCopy(urlContainer.current)) {
			return;
		}
		setCopied(true);
    }
    
    const share = "share" in navigator;
    const handleShare = async () => {
        const shareData = {
            title: "Conversation",
            text: "Let's chat",
            url
        }
        await (navigator as any).share(shareData)
    }
    
    return (
        <Center>
            <div style={{textAlign: 'center'}}>
                <p style={{color: "#666"}}>
                    Share this link to your friend / stranger to start conversation.
                </p>
                <Code>
					<span style={{flex: 1}} ref={urlContainer} onClick={handleCopy}>{url}</span>
					{ share 
						? <IconButton onClick={handleShare}><ShareIcon /></IconButton>
						: <IconButton onClick={handleCopy}><CopyIcon /></IconButton>
					}
				</Code>
				{copied && (
					<Alert style={{marginTop: 10}}>Link has been copied to your clipboard</Alert>
				)}
            </div>
        </Center>
    );
}

interface IUsernameProps {
	conversation: IConversation;
}
function Username(props: IUsernameProps) {
	const [ isConnecting, setConnecting ] = useState(false);
	const [ error, setError ] = useState("");
	const [ username, setUsername ] = useState("");
	const dispatch = useDispatch();
	const handleConnect = async (e: any) => {
		e.preventDefault();
		setConnecting(true);
		try {
			const { data } = await Axios.post(`/api/conversations/${props.conversation._id}/connect`, {
				username
			});
			setConnecting(false);
			dispatch({
				type: UPDATE,
				payload: data
			});

		} catch(err) {
			setError(err.response?.data ?? err.message);	
			setConnecting(false);
		}
	}

	return (
		<div style={{flex: 1}}>
			<form style={{display: "flex"}} onSubmit={handleConnect}>
				<TextField value={username} onChange={ e => setUsername(e.target.value?.toLowerCase()!) } style={{flex: 1}} placeholder="username" label="Enter username here" />
				<Button type="submit" disabled={!username} color="primary">Connect { isConnecting && <CircularProgress size={14} /> }</Button>
			</form>
			{ error && <Alert style={{marginTop: 10}} severity="error">{error}</Alert> }
		</div>
	)
}

export default function Welcome (props: IProps) {
	const [ mode, setMode ] = useState("link");
	const [ isChanging, setChanging ] = useState(false);
	const dispatch = useDispatch<Dispatch>();
	
	const handleMakeGroup = async () => {
		setChanging(true);
		await Axios.put(`/api/conversations/${props.conversation._id}`, { isGroup: !props.conversation.isGroup });
		dispatch({
			type: "@@conversation/update",
			payload: {
				_id: props.conversation._id,
				isGroup: !props.conversation.isGroup
			}
		});
		setChanging(false);
	}

	return (
		<div style={{flex: 0, display: "flex", justifyContent: "center", padding: "15px"}}>
			<div style={{ width: 600, maxWidth: "100%" }}>
				<ExpansionPanel expanded={mode==="link"} onChange={() => setMode("link")}>
					<ExpansionPanelSummary
						expandIcon={<ExpandMoreIcon />}
					>
						<Typography>Share link to connect</Typography>
					</ExpansionPanelSummary>
					<ExpansionPanelDetails>
						<ShareCode {...props} />
					</ExpansionPanelDetails>
				</ExpansionPanel>
				<ExpansionPanel expanded={mode==="code"} onChange={() => setMode("code")}>
					<ExpansionPanelSummary
					expandIcon={<ExpandMoreIcon />}
					>
						<Typography>Send invitation code instead</Typography>
					</ExpansionPanelSummary>
					<ExpansionPanelDetails>
						<AssignCode {...props} />
					</ExpansionPanelDetails>
				</ExpansionPanel>
				<ExpansionPanel expanded={mode==="username"} onChange={() => setMode("username")}>
					<ExpansionPanelSummary
					expandIcon={<ExpandMoreIcon />}
					>
						<Typography>Do you have username ?</Typography>
					</ExpansionPanelSummary>
					<ExpansionPanelDetails>
						<Username {...props} />
					</ExpansionPanelDetails>
				</ExpansionPanel>
				<div>
					Is it a group ?
					{isChanging && <CircularProgress thickness={4} size={12} />} <Switch
						onChange={handleMakeGroup}
						checked={props.conversation.isGroup}
					/>
				</div>
			</div>
		</div>
	)
}
