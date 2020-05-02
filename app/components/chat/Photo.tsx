import React, { useState, useEffect } from "react";
import { RouteComponentProps } from "react-router-dom";
import IconButton from "@material-ui/core/IconButton";
import IconBack from "@material-ui/icons/ArrowBack";
import "./photo.scss";
import qs from "qs";

interface IProps extends RouteComponentProps {
    
}
function Photo (props: IProps) {
    const [path, setPath] = useState<string>("");
    const [ isHeader, setHeader ] = useState(true);
    useEffect(() => {
        const q = qs.parse(props.location.search.substr(1));
        setPath(q.path);
    }, [props.location.search]);
    const handleBack = () => {
        props.history.goBack();
    }
    return (
        <div className="pages-photo">
            { isHeader && <header className="photo-header">
                <IconButton style={{color: "#fff"}} onClick={handleBack}><IconBack /></IconButton>
            </header> }
            <img onClick={() => setHeader(!isHeader)} style={{maxWidth: "100%"}} src={path} />
        </div>
    )
}

export default React.memo(Photo);
