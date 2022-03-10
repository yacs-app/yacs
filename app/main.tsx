import React from "react";
import ReactDOM from "react-dom";
import AppContainer from "./containers/AppContainer";
import { setConfig } from "react-hot-loader";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";

import "./libs/notification";
import store from "./store";

import "./refresh";
import { fetchAll } from "./modules/conversation/conversation.service";
import { Initialize } from "./modules/app/components/Initialize";

document.getElementById("page-loader")!.remove();

const app = document.createElement("div");
document.body.appendChild(app);
app.id = "app";

setConfig({
    reloadHooks: false
});

const render = (App: typeof AppContainer, root: HTMLDivElement) => {
    ReactDOM.render(
        <Provider store={store}>
            <BrowserRouter>
                <Initialize>
                    <App />
                </Initialize>
            </BrowserRouter>
        </Provider>,
        root
    );
};

render(AppContainer, app);
