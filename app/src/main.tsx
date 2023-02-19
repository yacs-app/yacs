import React from "react";
import { render } from "react-dom";
import type AppContainer from "./app/components/AppContainer";
import { setConfig } from "react-hot-loader";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";

import "../libs/notification";
import store from "./store";

import "./conversation/refresh";
import { Initialize } from "./app/components/Initialize";
import { SocketProvider } from "./socket-listener";

setConfig({
    reloadHooks: false,
});

export function renderApp(App: typeof AppContainer, root: HTMLDivElement) {
    render(
        <Provider store={store}>
            <SocketProvider>
                <BrowserRouter>
                    <Initialize>
                        <App />
                    </Initialize>
                </BrowserRouter>
            </SocketProvider>
        </Provider>,
        root
    );
}
