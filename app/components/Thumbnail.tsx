import React from "react";
import { UserInterface } from "../store/user/types";
import "./thumbnail.scss";
interface PropsInterface {
    user: UserInterface;
    size?: number;
}

export default ({user, size}: PropsInterface) => (
    <div className="thumbnail" style={{height:size,width:size,lineHeight:`${size}px`}}>{user.name[0]}</div>
);
