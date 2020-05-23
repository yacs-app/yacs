const scripts = new Map<string, boolean>();
export default function scriptLoader(path: string) {
    if (scripts.has(path)) {
        return Promise.resolve();
    }
    scripts.set(path, true);
    return new Promise(function(resolve, reject) {
        var script = document.createElement('script');
        script.type = 'text/javascript';
        script.async = true;
        script.src = path;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    })
};
