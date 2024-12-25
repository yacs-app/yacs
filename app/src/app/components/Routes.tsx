import React, { useMemo } from "react";
import ConversationContainer from "../../conversation/components/conversation.container";
import ChatContainer from "src/message/components/chat.container";
import { Route, Routes as Switch, useLocation } from "react-router";
import { Settings } from "../../settings";
import "../styles/main.scss";
import { TransitionGroup, CSSTransition } from "react-transition-group";
import PhotoComponent from "../../message/components/Photo";
import Connect from "./Connect";
import Details from "../../conversation/components/Details";
import Share from "../../conversation/components/Share";
import DiscoverPage from "../../discover/components/discover.page";
import { UserPage } from "src/user/components/user";
import { withRouter } from "src/router";

export interface IHeader {
    back?: string;
    content: React.ReactNode;
}

const Routes = () => {
    const location = useLocation();
    const key = useMemo(() => location.pathname.split("/")[1], [location.pathname]);
    return (
        <>
            <Switch>
                <Route path="/" element={withRouter(ConversationContainer)} />
                <Route
                    path="*"
                    element={
                        <TransitionGroup className="app">
                            <CSSTransition timeout={200} key={key} classNames="tr-route">
                                <Switch location={location}>
                                    <Route path="/@/:user" element={<UserPage />} />
                                    <Route path="/~/:token" element={<Connect />} />
                                    <Route path="/share" element={<Share />} />
                                    <Route path="/setting" element={<Settings />} />
                                    <Route path="/discover" element={<DiscoverPage />} />
                                    <Route path="/connect/:user" element={<Connect />} />
                                    <Route path="/:conversation" element={withRouter(ChatContainer)} />
                                </Switch>
                            </CSSTransition>
                            <CSSTransition timeout={200} key={location.key} classNames="tr-route">
                                <Switch location={location}>
                                    <Route path="/:conversation/photos/:photo" element={<PhotoComponent />} />
                                    <Route path="/:conversation/details" element={<Details />} />
                                </Switch>
                            </CSSTransition>
                        </TransitionGroup>
                    }
                />
            </Switch>
        </>
    );
};

export default Routes;
