import { timeConverter } from "../../helpers/timer-converter";
import { type IMessage, MessageStatus } from "../../message/types";
import { Call as CallIcon, PhoneMissed as MissedIcon } from "src/components/icons";
import { useSelector } from "src/store/hooks";
import { CallStatus } from "../types";

interface ICallHistoryProps {
  message: IMessage;
}

function useLiveCallLabel(messageId?: string) {
  return useSelector((state) => {
    const call = state.call;
    if (!call.active || !messageId || call.messageId !== messageId) {
      return undefined;
    }
    if (call.status === CallStatus.CONNECTED) {
      return "Ongoing call";
    }
    return call.type === "incoming" ? "Incoming call" : "Calling";
  });
}

function endedLabel(message: IMessage) {
  if (message.status === MessageStatus.ACCEPTED) {
    return message.size ? `Call · ${timeConverter(message.size)}` : "Call";
  }
  return message.isAuthor ? "No answer" : "Call";
}

export function useIsMissedCall(message: IMessage) {
  const isLive = useSelector((state) => state.call.active && state.call.messageId === message._id);
  return message.type === "call" && !isLive && !message.isAuthor && message.status === MessageStatus.SENT;
}

export function CallHistory({ message }: ICallHistoryProps) {
  const liveLabel = useLiveCallLabel(message._id);
  if (useIsMissedCall(message)) {
    return (
      <span className="inline-flex items-center gap-2 font-medium">
        <MissedIcon fontSize="small" className="text-danger" />
        Missed call
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <CallIcon fontSize="small" />
      {liveLabel ?? endedLabel(message)}
    </span>
  );
}
