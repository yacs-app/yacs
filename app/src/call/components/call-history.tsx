import { timeConverter } from "../../helpers/timer-converter";
import { type IMessage, MessageStatus } from "../../message/types";
import { Call as CallIcon, PhoneMissed as MissedIcon, PhoneDisabled as DeclinedIcon } from "src/components/icons";
import { useSelector } from "src/store/hooks";
import { CallStatus } from "../types";

interface ICallHistoryProps {
  message: IMessage;
}

type CallOutcome = "live" | "answered" | "declined" | "missed";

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

function callOutcome(message: IMessage, isLive: boolean): CallOutcome {
  switch (message.status) {
    case MessageStatus.ACCEPTED:
      return "answered";
    case MessageStatus.REJECTED:
      return "declined";
    case MessageStatus.MISSED:
      return "missed";
    default:
      return isLive ? "live" : "missed";
  }
}

export function useIsMissedCall(message: IMessage) {
  const isLive = useSelector((state) => state.call.active && state.call.messageId === message._id);
  return message.type === "call" && !message.isAuthor && callOutcome(message, isLive) === "missed";
}

export function CallHistory({ message }: ICallHistoryProps) {
  const liveLabel = useLiveCallLabel(message._id);
  const outcome = callOutcome(message, Boolean(liveLabel));
  if (outcome === "live") {
    return (
      <span className="inline-flex items-center gap-2">
        <CallIcon fontSize="small" />
        {liveLabel}
      </span>
    );
  }
  if (outcome === "answered") {
    return (
      <span className="inline-flex items-center gap-2">
        <CallIcon fontSize="small" />
        {message.size ? `Call · ${timeConverter(message.size)}` : "Call"}
      </span>
    );
  }
  if (outcome === "declined") {
    return (
      <span className="inline-flex items-center gap-2">
        <DeclinedIcon fontSize="small" />
        {message.isAuthor ? "Call declined" : "You declined"}
      </span>
    );
  }
  if (message.isAuthor) {
    return (
      <span className="inline-flex items-center gap-2">
        <MissedIcon fontSize="small" />
        No answer
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 font-medium">
      <MissedIcon fontSize="small" className="text-danger" />
      Missed call
    </span>
  );
}
