const scripts = new Map<string, boolean | Promise<void>>();
let promise: Promise<void> | null = null;
export async function scriptLoader(path: string): Promise<void> {
  const awaited = scripts.get(path);
  if (awaited) {
    if (awaited instanceof Promise) return awaited;
    return Promise.resolve();
  }
  promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.async = true;
    script.src = path;
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.appendChild(script);
  });

  scripts.set(path, promise);
  await promise;
  scripts.set(path, true);
  return promise;
}
