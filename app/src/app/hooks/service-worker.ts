import { useEffect } from "react";
import { useNavigate } from "react-router";

interface IPushMessageProps {
    data?: {
        type: "redirect";
        uri: string;
    };
}

export function useMessageListener() {
    const history = useNavigate();
    useEffect(() => {
        const handleMessage = ({ data }: IPushMessageProps) => {
            if (!data) {
                return;
            }
            if (data.type === "redirect") {
                history(data.uri, { replace: true });
            }
        };
        navigator.serviceWorker?.addEventListener("message", handleMessage);
        return () => navigator.serviceWorker?.removeEventListener("message", handleMessage);
    }, []);
}
