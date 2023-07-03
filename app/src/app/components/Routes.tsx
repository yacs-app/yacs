import React, { useMemo } from "react";
import ConversationContainer from "../../conversation/components/conversation.container";
import ChatContainer from "src/message/components/chat.container";
import { Route, Switch, useLocation } from "react-router-dom";
import { Settings } from "../../settings";
import "../styles/main.scss";
import { TransitionGroup, CSSTransition } from "react-transition-group";
import PhotoComponent from "../../message/components/Photo";
import Connect from "./Connect";
import Details from "../../conversation/components/Details";
import Share from "../../conversation/components/Share";
import DiscoverPage from "../../discover/components/discover.page";
import { UserPage } from "src/user/components/user";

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
                        <Route path="/@:user" component={UserPage} />
                        <Route path="/~:token" component={Connect} />
                        <Route path="/share" component={Share} />
                        <Route path="/setting" component={Settings} />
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
