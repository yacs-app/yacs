import React from "react";
import type { IUser } from "../store/user/types";
import "./thumbnail.scss";

interface IProps {
    user?: IUser;
    size?: number;
}

export default ({ user, size }: IProps) => (
    <div
        className="thumbnail"
        style={{ height: size, width: size, lineHeight: `${size}px` }}
    >
        {user && user.name ? user.name[0] : "N"}
    </div>
);
