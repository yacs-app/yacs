import { timeConverter } from "../../helpers/timer-converter";
import { type IMessage, MessageStatus } from "../../message/types";
import { Call as CallIcon, PhoneMissed as MissedIcon } from "src/components/icons";

interface ICallHistoryProps {
  message: IMessage;
}

export function CallHistory({ message }: ICallHistoryProps) {
  if (message.status === MessageStatus.SENT) {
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
      {message.status === MessageStatus.ACCEPTED ? `Call · ${timeConverter(message.size)}` : "Call"}
    </span>
  );
}
