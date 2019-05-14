import React from "react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import { library, IconProp } from "@fortawesome/fontawesome-svg-core";
import {faPlus, faPaperPlane, faArrowLeft} from "@fortawesome/free-solid-svg-icons";

library.add(
    faPlus, faPaperPlane, faArrowLeft
)
interface PropsInterface {
    name: IconProp;
}

export default ({name, ...props}: PropsInterface) => {
    return (
        <FontAwesomeIcon icon={name} {...props} />
    );
}
