import React, { useMemo } from "react";
import ConversationContainer from "../containers/ConversationContainer";
import ChatContainer from "../containers/ChatContainer";
import { Route, Switch, useLocation } from "react-router-dom";
import Setting from "./Setting";
import "./main.scss";
import { TransitionGroup, CSSTransition } from "react-transition-group";
import PhotoComponent from "./chat/Photo";
import Connect from "./Connect";
import Details from "./conversation/Details";
import Share from "./Share";
import { createBreakpoint } from "react-use";

const useBreakpoint = createBreakpoint({
    desktop: 768,
    mobile: 300
});

function DesktopRoutes() {
    return (
        <>
            <Route path="/" component={ConversationContainer} />
            <Switch>
                <Route path="/share" component={Share} />
                <Route path="/setting" component={Setting} />
                <Route path="/connect/:user" component={Connect} />
                <Route
                    path="/:conversation"
                    component={ChatContainer}
                />
            </Switch>
            <Route
                path="/:conversation/photos"
                component={PhotoComponent}
            />
            <Route
                path="/:conversation/details"
                component={Details}
            />
        </>
    );
}

function Routes() {
    const breakpoint = useBreakpoint();
    if (breakpoint === "mobile") {
        return (
            <MobileRoutes />
        );
    }
    return (
        <DesktopRoutes />
    );
}

export interface IHeader {
    back?: string;
    content: React.ReactNode;
}

const MobileRoutes = () => {
    const location = useLocation();
    const key = useMemo(() => location.pathname.split("/")[1], [
        location.pathname,
    ]);
    return (
        <>
            <Route path="/" component={ConversationContainer} />
            <TransitionGroup className="app">
                <CSSTransition timeout={200} key={key} classNames="tr-route">
                    <Switch location={location}>
                        <Route path="/share" component={Share} />
                        <Route path="/setting" component={Setting} />
                        <Route path="/connect/:user" component={Connect} />
                        <Route
                            path="/:conversation"
                            component={ChatContainer}
                        />
                    </Switch>
                </CSSTransition>
                <CSSTransition
                    timeout={200}
                    key={location.key}
                    classNames="tr-route"
                >
                    <Switch location={location}>
                        <Route
                            path="/:conversation/photos"
                            component={PhotoComponent}
                        />
                        <Route
                            path="/:conversation/details"
                            component={Details}
                        />
                    </Switch>
                </CSSTransition>
            </TransitionGroup>
        </>
    );
};

export default Routes;
