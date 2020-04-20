import React from "react";
import Button from "@material-ui/core/Button";
import {Link} from "react-router-dom";
import styled from "styled-components";

const Message = styled.div`
`;

const Container = styled.div`
	color: #444;
	margin-top: 100px;
	padding: 0 20px;
	display: flex;
	align-items: center;
	justify-content: center;
	line-height: 2em;
`;

export default () => {
	return (
		<Container>
			<div>
				<h3 style={{textAlign: "center"}}>Welcome to YACS (Yet another chatting software)</h3>
				<p>Want to talk to your friends or strangers, but don't want to share your contacts.</p>
				<p>Just start with sweet little button on your bottom right and share the link you want to talk.</p>
				<p>You can enable notification so you won't miss anything or install it on phone/desktop go to setting.</p>
				<Link to="/setting"><Button>Setting</Button></Link>
			</div>
		</Container>
	)
}
