import React from "react";
import ReactDOM from "react-dom";

import AppContainer from "./containers/AppContainer";
import { setConfig } from 'react-hot-loader';
import { hot } from 'react-hot-loader/root';


setConfig({
    reloadHooks: false
});

import { Provider } from "react-redux";
import store from "./store";

const render = (App: any, app: HTMLDivElement) => {
    return ReactDOM.render(
        <Provider store={store}><App /></Provider>,
    app);
}

export default (app: HTMLDivElement) => {
    render(hot(AppContainer), app);
};
