import React from "react";
import { IUser } from "../store/user/types";
import "./thumbnail.scss";
interface PropsInterface {
    user: IUser;
    size?: number;
}

export default ({user, size}: PropsInterface) => (
    <div className="thumbnail" style={{height:size,width:size,lineHeight:`${size}px`}}>{user.name[0]}</div>
);
