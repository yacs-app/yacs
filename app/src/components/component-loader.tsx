import React, { Suspense, type ComponentType } from "react";
import { Loading } from "@yacs/ui";

type ComponentLoaderCallback<T> = () => Promise<{ default: ComponentType<T> }>;

export default function componentLoader<T extends object>(callback: ComponentLoaderCallback<T>) {
  const LazyComponent = React.lazy(callback);
  return function Component(props: T) {
    return (
      <Suspense fallback={<Loading />}>
        <LazyComponent {...(props as any)} />
      </Suspense>
    );
  };
}
