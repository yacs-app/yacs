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

interface IProps {
}
export interface IHeader {
    back?: string;
    content: React.ReactNode;
}

export default () => {
    return (
        <Switch>
            <Route exact path="/" component={ConversationContainer} />
            <Route path="/setting" component={Setting} />
            <Route exact path="/:conversation" component={ChatContainer} />
        </Switch>
    );
}
