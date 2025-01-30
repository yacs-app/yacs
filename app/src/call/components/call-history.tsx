import styled from "@emotion/styled";
import { timeConverter } from "../../helpers/timer-converter";
import { type IMessage } from "../../message/message-types";
import { MessageStatus } from "../../message/message-types";
import { Call as CallIcon } from "@yacs/ui/icons";

interface ICallHistoryProps {
  message: IMessage;
}

const Missed = styled.span`
  color: red;
`;

const renderStatus = (message: IMessage) => {
  switch (message.status) {
    case MessageStatus.SENT:
      return <Missed>Missed</Missed>;
    case MessageStatus.ACCEPTED:
      return <div>{timeConverter(message.size)}</div>;
    default:
      return null;
  }
};

export default function CallHistory(props: ICallHistoryProps) {
  const { message } = props;
  return (
    <div>
      <CallIcon />
      <div>{renderStatus(message)}</div>
    </div>
  );
}
