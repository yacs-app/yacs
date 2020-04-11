import React, { ReactNode } from "react";
import styled from "styled-components";

const Header = styled.div`
	padding: 10px 15px;
	border-bottom: 1px solid #BBB;
	background: #f1f1f1;
`;

const Card = styled.div`
	padding: 15px;
	background: #fff;
`;

const Container = styled.div`
	border: 1px solid #BABABA;
`;

interface IProps {
	header?: ReactNode;
	children: ReactNode;
}

export default (props: IProps) => {
	return (
		<Container>
			{props.header && <Header>{props.header}</Header>}
			<Card>{props.children}</Card>
		</Container>
	)
}