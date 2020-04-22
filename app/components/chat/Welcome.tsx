import React, {useState} from "react";
import { IConversation } from "../../store/conversation/types";
import IconButton from "@material-ui/core/IconButton";
import CircularProgress from "@material-ui/core/CircularProgress";
import Card from "@material-ui/core/Card";
import CardContent from "@material-ui/core/CardContent";
import ExpandMoreIcon from "@material-ui/icons/ExpandMore";

import ShareIcon from "@material-ui/icons/Share";
import CopyIcon from "@material-ui/icons/FileCopy";
import documentCopy from "../../libs/documentCopy";
import Axios from "axios";
import { Button, Divider, TextField, ExpansionPanel, ExpansionPanelSummary, ExpansionPanelDetails, Typography } from "@material-ui/core";
import { Center } from "../Loading";
import Alert from "@material-ui/lab/Alert";
import styled from "styled-components";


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
					style={{flex: 1}} name="code" placeholder="Enter your code here."
				/>
				<Button type="submit" disabled={!code}>Save &nbsp;{ loading && <CircularProgress size={16} thickness={4} /> }</Button>
			</form>
			<br	/>
			{ success && (
				<Alert severity="success">Share your invitation code <strong>{success}</strong> with your friend / stranger</Alert>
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
`

const ShareCode = (props: IProps) => {
	const [copied, setCopied] = useState(false);
    const url = document.location.href;
    const handleCopy = (e: any) => {
        if (!documentCopy(e.target)) {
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
					<span onClick={handleCopy}>{url}</span>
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


export default (props: IProps) => {
	const [ mode, setMode ] = useState("link")
	return (
		<Center>
			<div style={{width: 600, maxWidth: "95%"}}>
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
					<Typography>Or send invitation code</Typography>
				</ExpansionPanelSummary>
				<ExpansionPanelDetails>
					<AssignCode {...props} />
				</ExpansionPanelDetails>
			</ExpansionPanel>
			</div>
		</Center>
	)
}