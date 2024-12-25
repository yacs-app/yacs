import React, { useState, useEffect, type ReactElement } from "react";
import { Loading } from "ui";

type ComponentType<T> = Promise<{
    default: React.FC<T> | React.ComponentClass<T>;
}>;

export default function componentLoader<T>(callback: () => ComponentType<T>) {
    return function Component(props: T) {
        const [component, setComponent] = useState<ReactElement | null>(null);
        useEffect(() => {
            callback().then(({ default: MyComponent }) => {
                setComponent(<MyComponent {...(props as any)} />);
            });
        }, []);
        if (!component) {
            return <Loading />;
        }
        return component;
    };
}
