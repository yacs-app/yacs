import React, { useState, useEffect } from "react";
import { RouteComponentProps } from "react-router-dom";
import IconButton from "@material-ui/core/IconButton";
import IconBack from "@material-ui/icons/ArrowBack";
import "./photo.scss";
import Image from "material-ui-image";
import qs from "qs";

interface IProps extends RouteComponentProps {
    
}
export default (props: IProps) => {
    const [path, setPath] = useState<string>("");
    useEffect(() => {
        const q = qs.parse(props.location.search.substr(1));
        setPath(q.path);
    }, [props.location.search]);
    const handleBack = () => {
        props.history.goBack();
    }
    return (
        <div className="pages-photo">
            <header className="photo-header">
                <IconButton style={{color: "#fff"}} onClick={handleBack}><IconBack /></IconButton>
            </header>
            <img style={{maxWidth: "100%"}} src={path} />
        </div>
    )
}