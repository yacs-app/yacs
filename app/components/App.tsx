import React, { useState } from "react";
import ConversationContainer from "../containers/ConversationContainer";
import "./app.scss";
import ChatContainer from "../containers/ChatContainer";
import { BrowserRouter, Route, Switch, Link } from "react-router-dom";
import Loading from "./Loading";
import styled from "styled-components";
import { colors } from "../theme";
import Setting from "./Setting";
import IconButton from "@material-ui/core/IconButton";
import MenuIcon from "@material-ui/icons/Menu";
import ArrowBack from "@material-ui/icons/ArrowBack";

const Header = styled.header`
    background: ${colors.primary};
    padding: 10px;
    color: #fff;
    display: flex;
    align-items: center;
`;

const Container = styled.div`
    height: 100%;
    flex-direction: column;
    display: flex;
`;

interface IProps {
    isLoading: boolean;
}

export interface IHeader {
    back?: string;
    content: React.ReactNode;
}

export default ({isLoading}: IProps) => {
    const [ header, setHeader ] = useState<IHeader>({content: "YACS"});
    if (typeof header.content === "string") {
        header.content = <b>{header.content}</b>
    }
    return (
    <BrowserRouter>
        <Loading loading={isLoading}>
            <Container>
                <Header>
                    <nav>{ header.back
                        ? <Link to={header.back}><IconButton><ArrowBack style={{color: '#fff'}} /></IconButton></Link>
                        : <Link to="/setting"><IconButton><MenuIcon style={{color: '#fff'}} /></IconButton></Link>
                    }</nav>
                    <div>{header.content}</div>
                </Header>
                <section style={{flex: 1, overflow: 'auto'}}>
                    <Switch>
                        <Route exact path="/" render={props => <ConversationContainer {...props} setHeader={setHeader} />} />
                        <Route path="/setting" render={props => <Setting {...props} setHeader={setHeader} />} />
                        <Route exact path="/:conversation" render={props => <ChatContainer {...props} setHeader={setHeader} />} />
                    </Switch>
                </section>
            </Container>
        </Loading>
    </BrowserRouter>
);
    }
