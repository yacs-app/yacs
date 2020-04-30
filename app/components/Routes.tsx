import React, { useState, useEffect } from "react";
import ConversationContainer from "../containers/ConversationContainer";
import ChatContainer from "../containers/ChatContainer";
import { Route, Switch, useLocation } from "react-router-dom";
import { colors } from "../theme";
import Setting from "./Setting";
import IconButton from "@material-ui/core/IconButton";
import "./main.scss";
import { TransitionGroup, CSSTransition } from "react-transition-group";
import PhotoComponent from "./chat/Photo";
interface IProps {
}
export interface IHeader {
    back?: string;
    content: React.ReactNode;
}

const Routes = () => {
    const location = useLocation();
    return (
        <>
            <Route path="/" component={ConversationContainer} />
            <TransitionGroup className="app">
                <CSSTransition timeout={200} key={location.pathname.split("/")[1]} classNames="tr-route">
                <Switch location={location}>
                    <Route path="/setting" component={Setting} />
                    <Route path="/:conversation" component={ChatContainer} />
                </Switch>
                </CSSTransition>
                <CSSTransition timeout={200} key={location.key} classNames="tr-route">
                <Switch location={location}>
                    <Route path="/:conversation/photos" component={PhotoComponent} />
                </Switch>
                </CSSTransition>
            </TransitionGroup>
        </>
    );
}

export default Routes;
