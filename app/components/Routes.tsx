import React, { useMemo } from "react";
import ConversationContainer from "../src/conversation/components/ConversationContainer";
import ChatContainer from "../src/message/components/ChatContainer";
import { Route, Switch, useLocation } from "react-router-dom";
import Setting from "./Setting";
import "./main.scss";
import { TransitionGroup, CSSTransition } from "react-transition-group";
import PhotoComponent from "../src/message/components/Photo";
import Connect from "./Connect";
import Details from "./conversation/Details";
import Share from "./Share";
import DiscoverPage from "../src/discover/components/discover.page";

export interface IHeader {
    back?: string;
    content: React.ReactNode;
}

const Routes = () => {
    const location = useLocation();
    const key = useMemo(() => location.pathname.split("/")[1], [location.pathname]);
    return (
        <>
            <Route path="/" component={ConversationContainer} />
            <TransitionGroup className="app">
                <CSSTransition timeout={200} key={key} classNames="tr-route">
                    <Switch location={location}>
                        <Route path="/share" component={Share} />
                        <Route path="/setting" component={Setting} />
                        <Route path="/discover" component={DiscoverPage} />
                        <Route path="/connect/:user" component={Connect} />
                        <Route path="/:conversation" component={ChatContainer} />
                    </Switch>
                </CSSTransition>
                <CSSTransition timeout={200} key={location.key} classNames="tr-route">
                    <Switch location={location}>
                        <Route path="/:conversation/photos/:photo" component={PhotoComponent} />
                        <Route path="/:conversation/details" component={Details} />
                    </Switch>
                </CSSTransition>
            </TransitionGroup>
        </>
    );
};

export default Routes;
