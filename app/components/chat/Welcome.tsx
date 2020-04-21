import React, {useState} from "react";
import { IConversation } from "../../store/conversation/types";
import Input from "@material-ui/core/Input";
import IconButton from "@material-ui/core/IconButton";
import CircularProgress from "@material-ui/core/CircularProgress";
import Card from "@material-ui/core/Card";
import CardContent from "@material-ui/core/CardContent";

import ShareIcon from "@material-ui/icons/Share";
import documentCopy from "../../libs/documentCopy";
import Axios from "axios";

import styled from "styled-components";
import { Button, Divider, TextField } from "@material-ui/core";

const Center = styled.div`
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
    text-align: center;
`;


interface IProps {
	conversation: IConversation;
}


const AssignCode = (props: IProps) => {
	const [ loading, setLoading ] = useState(false);
	const handleSave = async (e: any) => {
		e.preventDefault();
		const code = e.target.code.value;
		if (!code) {
			return;
		}
		if (loading) {
			return;
		}
		setLoading(true);
		try {
			await Axios.put(`/api/conversations/${props.conversation._id}`, {code});
			alert("You can now share your code to your friend/stranger to join the conversation");
		} catch(err) {
			alert(err.response?.data ?? err.message);
		}
		setLoading(false);
	}
	return (
		<Card>
			<CardContent>
			<div style={{color: "#444"}}>Alternatively you can set your own invitation code.</div>
			<form style={{display: "flex", justifyContent:"space-between"}} onSubmit={handleSave}>
				<TextField
					label="Set your code"
					style={{flex: 1}} name="code" placeholder="Enter your code here."
				/>
				<Button type="submit">Save &nbsp;{ loading && <CircularProgress size={16} thickness={4} /> }</Button>
			</form>
		</CardContent>
		</Card>
	)	
}


export default (props: IProps) => {
    const url = document.location.href;
    const handleCopy = (e: any) => {
        documentCopy(e.target);
        e.target.click();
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
            <div style={{maxWidth: '80%', textAlign: 'center'}}>
                <p>
                    Please share this link to your friend, if he opens you should be able to talk to him.
                </p>
                <div><span style={{wordWrap: "break-word"}} onClick={handleCopy}>{url}</span></div>
                { share && <div>
                    <IconButton onClick={handleShare} size="small"><ShareIcon /></IconButton>
                </div> }
				<br/>
				<Divider />
				<AssignCode conversation={props.conversation} />
            </div>
        </Center>
    );
}
