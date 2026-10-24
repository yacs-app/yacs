import React, { Suspense, type ComponentType } from "react";
import { Loading } from "src/ui";

interface LazyModule<T> {
  default: ComponentType<T>;
}

type ComponentLoaderCallback<T> = () => Promise<LazyModule<T>>;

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
