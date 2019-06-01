import React from "react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import { library, IconProp } from "@fortawesome/fontawesome-svg-core";
import {faPlus, faPaperPlane, faArrowLeft, faSpinner} from "@fortawesome/free-solid-svg-icons";

library.add(
    faPlus, faPaperPlane, faArrowLeft, faSpinner
);

interface IProps {
    name: IconProp;
}

export default ({name, ...props}: IProps) => {
    return (
        <FontAwesomeIcon icon={name} {...props} />
    );
}
