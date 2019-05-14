import React from "react";
import ReactDOM from "react-dom";

import AppContainer from "./containers/AppContainer";
import { Provider } from "react-redux";
import store from "./store";

export default (app: HTMLDivElement) => {
    ReactDOM.render(<Provider store={store}><AppContainer /></Provider>, app);
};
