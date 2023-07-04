import { useEffect } from "react";
import { useHistory } from "react-router-dom";

interface IPushMessageProps {
    data?: {
        type: "redirect";
        uri: string;
    };
}

export function useMessageListener() {
    const history = useHistory();
    useEffect(() => {
        const handleMessage = ({ data }: IPushMessageProps) => {
            if (!data) {
                return;
            }
            if (data.type === "redirect") {
                history.replace(data.uri);
            }
        };
        navigator.serviceWorker?.addEventListener("message", handleMessage);
        return () => navigator.serviceWorker?.removeEventListener("message", handleMessage);
    }, []);
}
