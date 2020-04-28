import React, { useState } from "react";
import ConversationContainer from "../containers/ConversationContainer";
import ChatContainer from "../containers/ChatContainer";
import { BrowserRouter, Route, Switch, Link, useLocation } from "react-router-dom";
import Loading from "./Loading";
import styled from "styled-components";
import { colors } from "../theme";
import Setting from "./Setting";
import IconButton from "@material-ui/core/IconButton";
import "./main.scss";
import { TransitionGroup, CSSTransition } from "react-transition-group";

interface IProps {
}
export interface IHeader {
    back?: string;
    content: React.ReactNode;
}

export default () => {
    const location = useLocation();
    return (
        <>
            <Route path="/" component={ConversationContainer} />
            <TransitionGroup className="app">
                <CSSTransition timeout={200} key={location.key} classNames="tr-route">
                <Switch location={location}>
                    <Route path="/setting" component={Setting} />
                    <Route path="/:conversation" component={ChatContainer} />
                </Switch>
                </CSSTransition>
            </TransitionGroup>
        </>
    );
}
