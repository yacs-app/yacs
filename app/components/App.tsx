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
}
export interface IHeader {
    back?: string;
    content: React.ReactNode;
}

export default () => {
    return (
        <BrowserRouter>
            <Container>
                <Switch>
                    <Route exact path="/" component={ConversationContainer} />
                    <Route path="/setting" component={Setting} />
                    <Route exact path="/:conversation" component={ChatContainer} />
                </Switch>
            </Container>
        </BrowserRouter>
    );
    }
