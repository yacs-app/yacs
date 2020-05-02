import React from "react";
import Button from "@material-ui/core/Button";
import {Link} from "react-router-dom";
import styled from "styled-components";
import {SettingScreen} from "./Setting";
import logo from "../assets/logo.svg";

const Message = styled.div`
`;

const Container = styled.div`
	color: #444;
	padding: 0 15px;
	line-height: 2em;
	flex: 1 1 auto;
	align-items: center;
	display: flex;
	justify-content: center;
	overflow: auto;
`;

const Content = styled.div`
	padding: 0 20px;
`;

const Logo = styled.img`
	--size: 140px;
	height: var(--size);
	width: var(--size);
	margin: 0 auto;
	display: block;
`;

export default () => {
	return (
		<Container>
			<Content>
				<Logo src={logo} />
				<h3 style={{textAlign: "center"}}>
					Welcome to YACS
					<div><small>(Yet another chatting software)</small></div>
				</h3>
				<div className="text-center">
					Chat with your friends or strangers without sharing your contacts.
					<p>Let's start with taping on little plus button sitting in the corner.</p>
				</div>
			</Content>
		</Container>
	)
}
