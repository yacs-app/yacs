import React from "react";
import ConversationContainer from "../containers/ConversationContainer";
import "./app.scss";
import ChatContainer from "../containers/ChatContainer";
import { BrowserRouter as Router, Route, Link } from "react-router-dom";
import Loading from "./Loading";

interface IProps {
    isLoading: boolean;
}

export default ({isLoading}: IProps) => (
    <Loading loading={isLoading}>
        <div>
            <Router>
                <Route exact path={"/"} component={ConversationContainer} />
                <Route exact path={"/:conversation"} component={ChatContainer} />
            </Router>
        </div>
    </Loading>
);
