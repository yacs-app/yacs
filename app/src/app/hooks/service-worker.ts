import { useEffect } from "react";
import { useNavigate } from "react-router";

interface IRedirectMessage {
  type: "redirect";
  uri: string;
}

interface IPushMessageProps {
  data?: IRedirectMessage;
}
const isSupported = navigator.serviceWorker;
export function useMessageListener() {
  const navigate = useNavigate();
  useEffect(() => {
    if (!isSupported) return;
    function handleMessage({ data }: IPushMessageProps) {
      if (!data) {
        return;
      }
      if (data.type === "redirect") {
        navigate(data.uri, { replace: true });
      }
    }
    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () => navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [navigate]);
}
