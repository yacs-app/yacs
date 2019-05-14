import React from "react";
import "./composer.scss";
import Icon from "./Icon";

export default () => (
    <div className="composer">
        <div className="composer-input-container">
            <div className="composer-input-shadow"></div>
            <textarea className="composer-input"></textarea>
        </div>
        <div className="composer-action-container">
            <button className="btn-send"><Icon name={'paper-plane'} /></button>
        </div>
    </div>
);
