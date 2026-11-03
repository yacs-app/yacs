import { useEffect } from "react";
import { useNavigate } from "react-router";
import { openCall } from "src/call/service";

interface IRedirectMessage {
  type: "redirect";
  uri: string;
}

interface ICallMessage {
  type: "call";
  uri: string;
  messageId: string;
  answer: boolean;
}

interface IPushMessageProps {
  data?: IRedirectMessage | ICallMessage;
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
      if (data.type === "call") {
        openCall(data.messageId, data.answer);
      }
      navigate(data.uri, { replace: true });
    }
    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () => navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [navigate]);
}
