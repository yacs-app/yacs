import type { IUser } from "../../user/types";
import { Wait } from "src/ui";
import * as callService from "../call-service";
import { type ICallState, CallStatus } from "../types";
import { timeConverter } from "../../helpers/timer-converter";
import { avatarMale as defaultAvatar } from "../../user/assets";
import { Alert, Button, Divider, Modal } from "src/ui";
import { useSelector } from "src/store/hooks";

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
  user: IUser;
  call: ICallState;
}

function Call({ user, ...props }: IProps) {
  return (
    <>
      <img alt={user.name} className="w-full" src={user.photo?.large ?? defaultAvatar} />
      <div className="p-4">
        <div className="text-center">
          <strong>{user.name}</strong>
        </div>
        <Divider className="!my-2.5" />
        {props.call.type === "incoming" ? <IncomingCall call={props.call} /> : <OutgoingCall call={props.call} />}
        {props.call.error && <Alert severity="error">{props.call.error}</Alert>}
      </div>
    </>
  );
}

export function CallScreen() {
  const call = useSelector((state) => state.call);
  const user = useSelector((state) => state.conversation.data.find((c) => c._id === call.conversationId)?.user);
  if (!user) {
    return null;
  }
  return (
    <Modal className="flex items-center justify-center" open={call.active}>
      <div className="w-75 overflow-hidden rounded-2xl bg-surface text-ink shadow-xl outline-none">
        <Call user={user} call={call} />
      </div>
    </Modal>
  );
}
