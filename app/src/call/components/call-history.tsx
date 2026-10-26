import { timeConverter } from "../../helpers/timer-converter";
import { type IMessage } from "../../message/message-types";
import { MessageStatus } from "../../message/message-types";
import { Call as CallIcon, PhoneMissed as MissedIcon } from "src/ui/icons";

interface ICallHistoryProps {
  message: IMessage;
}

export default function CallHistory({ message }: ICallHistoryProps) {
  if (message.status === MessageStatus.SENT) {
    return (
      <span className="inline-flex items-center gap-2 font-medium text-danger">
        <MissedIcon fontSize="small" />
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
