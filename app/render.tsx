import React from "react";
import ReactDOM from "react-dom";

import AppContainer from "./containers/AppContainer";

export default (app: HTMLDivElement) => {
    ReactDOM.render(<AppContainer />, app);
};
