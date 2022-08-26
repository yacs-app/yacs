import React from "react";
import ReactDOM from "react-dom";
import AppContainer from "./app/components/AppContainer";
import { setConfig } from "react-hot-loader";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";

import "../libs/notification";
import store from "./store";

import "./conversation/refresh";
import { Initialize } from "./app/components/Initialize";
import { SocketProvider } from "./socket-listener";

document.getElementById("page-loader")!.remove();

const app = document.createElement("div");
document.body.appendChild(app);
app.id = "app";

setConfig({
    reloadHooks: false,
});

const render = (App: typeof AppContainer, root: HTMLDivElement) => {
    ReactDOM.render(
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
};

render(AppContainer, app);
