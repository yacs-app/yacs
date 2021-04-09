import React from "react";
import ReactDOM from "react-dom";
import AppContainer from "./containers/AppContainer";
import { setConfig } from "react-hot-loader";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";

import "./libs/notification";
import store from "./store";

import "./refresh";
import { fetchAll } from "./services/conversation";

document.getElementById("page-loader")!.remove();

const app = document.createElement("div");
document.body.appendChild(app);
app.id = "app";

setConfig({
    reloadHooks: false
});

const render = (App: any, root: HTMLDivElement) => {
    ReactDOM.render(
        <Provider store={store}>
            <BrowserRouter>
                <App />
            </BrowserRouter>
        </Provider>,
        root
    );
};

render(AppContainer, app);
