import { useEffect, useMemo } from "react";
import styled from "@emotion/styled";
import { type IConversation } from "../../conversation/types";
import { Wait } from "src/ui";
import * as callService from "../call-service";
import { type ICallState, CallStatus } from "../types";
import { timeConverter } from "../../helpers/timer-converter";
import { avatarMale as defaultAvatar } from "../../user/assets";
import { Alert, Button, Divider, Modal } from "src/ui";
import { useSelector } from "src/store/hooks";

const Container = styled.div`
  position: absolute;
  background-color: #fff;
  width: 300px;
  &:focus {
    outline: none;
  }
`;

const Content = styled.div`
  padding: 15px;
`;

interface IIncomingCallProps {
  call: ICallState;
}

function IncomingCall(props: IIncomingCallProps) {
  if (props.call.status === CallStatus.CONNECTING) {
    return (
      <>
        <Wait style={{ fontWeight: "bold" }}>Incoming call</Wait>
        <div className="text-right">
          <Button color="primary" onClick={() => callService.answer()}>
            Answer
          </Button>
          <Button color="secondary" onClick={() => callService.cancel()}>
            Cancel
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <div>{timeConverter(props.call.duration)}</div>
      <div className="text-right">
        <Button color="secondary" onClick={() => callService.disconnect()}>
          Disconnect
        </Button>
      </div>
    </>
  );
}

interface IOutgoingCallProps {
  call: ICallState;
}
function OutgoingCall(props: IOutgoingCallProps) {
  if (props.call.status === CallStatus.CONNECTING) {
    return (
      <>
        <Wait style={{ fontWeight: "bold" }}>Calling</Wait>
        <div className="text-right">
          <Button color="secondary" onClick={() => callService.cancel()}>
            Cancel
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <div>{timeConverter(props.call.duration)}</div>
      <div className="text-right">
        <Button color="secondary" onClick={() => callService.disconnect()}>
          Disconnect
        </Button>
      </div>
    </>
  );
}

interface IProps {
  conversation: IConversation;
  call: ICallState;
}

function Call(props: IProps) {
  const { conversation } = props;
  const user = conversation.user!;
  useEffect(() => {}, []);
  return (
    <>
      <img alt={user.name} className="w-full" src={user.photo?.large ?? defaultAvatar} />
      <Content>
        <div className="text-center">
          <strong>{user.name}</strong>
        </div>
        <Divider style={{ margin: "10px 0" }} />
        {props.call.type === "incoming" ? <IncomingCall call={props.call} /> : <OutgoingCall call={props.call} />}
        {props.call.error && <Alert severity="error">{props.call.error}</Alert>}
      </Content>
    </>
  );
}

export function CallScreen() {
  const [call, conversations] = useSelector(({ call, conversation }) => [call, conversation.data]);
  const conversation = useMemo(() => {
    const c = conversations.find((newC) => newC._id === call.conversationId);
    return c!;
  }, [call.conversationId]);

  return (
    <Modal className="flex justify-center items-center" open={call.active}>
      <Container>
        <Call conversation={conversation} call={call} />
      </Container>
    </Modal>
  );
}
