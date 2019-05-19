import * as React from "react";

export default (props: any) => {
    if (props.loading) {
        return <div className="page-loading">Loading...</div>;
    }
    return props.children;
};
