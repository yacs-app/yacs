/* eslint-disable react/jsx-props-no-spreading */
import React, { useState, useEffect } from "react";
import Loading from "./ui/Loading";

type ComponentType<T> = Promise<{
    default: React.FC<T> | React.ComponentClass<T>;
}>;

export default function componentLoader<T = {}>(callback: () => ComponentType<T>) {
    return function Component(props: T) {
        const [component, setComponent] = useState<React.ReactElement | null>(null);
        useEffect(() => {
            callback().then(({ default: MyComponent }) => {
                setComponent(<MyComponent {...props} />);
            });
        }, []);
        if (!component) {
            return <Loading />;
        }
        return component;
    };
}
