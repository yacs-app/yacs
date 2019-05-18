import * as React from "react";

export default (props: any) => {
    if (props.loading) {
        return <div>Loading...</div>;
    }
    return props.children;
};
