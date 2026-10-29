import { lazy, Suspense, type ComponentType } from "react";
import { Loading } from "src/components/ui";

export function componentLoader<P extends object>(load: () => Promise<ComponentType<P>>) {
  const LazyComponent = lazy(() => load().then((component) => ({ default: component })));
  return function Component(props: P) {
    return (
      <Suspense fallback={<Loading />}>
        <LazyComponent {...props} />
      </Suspense>
    );
  };
}
