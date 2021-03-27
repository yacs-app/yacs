const scripts = new Map<string, boolean>();
export default function scriptLoader(path: string): Promise<void> {
    if (scripts.has(path)) {
        return Promise.resolve();
    }
    scripts.set(path, true);
    return new Promise(((resolve, reject) => {
        const script = document.createElement('script');
        script.type = 'text/javascript';
        script.async = true;
        script.src = path;
        script.onload = () => resolve();
        script.onerror = reject;
        document.head.appendChild(script);
    }));
}
