import type { IUser } from "../../user/types";
import { Wait } from "src/components/ui";
import * as callService from "../call-service";
import { type ICallState, CallStatus } from "../types";
import { timeConverter } from "../../helpers/timer-converter";
import { avatarMale as defaultAvatar } from "../../user/assets";
import { Alert, Button, Divider, Image, Modal } from "src/components/ui";
import { useSelector } from "src/store/hooks";

interface CallControlsProps {
  call: ICallState;
}

function CallControls({ call }: CallControlsProps) {
  if (call.status === CallStatus.CONNECTED) {
    return (
      <>
        <div className="text-center text-lg font-semibold tabular-nums">{timeConverter(call.duration)}</div>
        <div className="text-right">
          <Button color="error" onClick={() => callService.disconnect()}>
            Hang up
          </Button>
        </div>
      </>
    );
  }
  if (call.status === CallStatus.JOINING) {
    return (
      <>
        <Wait className="font-bold">Connecting</Wait>
        <div className="text-right">
          <Button color="error" onClick={() => callService.disconnect()}>
            Hang up
          </Button>
        </div>
      </>
    );
  }
  if (call.type === "incoming") {
    return (
      <>
        <Wait className="font-bold">Incoming call</Wait>
        <div className="text-right">
          <Button color="primary" onClick={() => callService.answer()}>
            Answer
          </Button>
          <Button color="error" onClick={() => callService.cancel()}>
            Decline
          </Button>
        </div>
      </>
    );
  }
  return (
    <>
      <Wait className="font-bold">Calling</Wait>
      <div className="text-right">
        <Button color="error" onClick={() => callService.cancel()}>
          Cancel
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
      <Image alt={user.name} className="w-full" src={user.photo?.large ?? defaultAvatar} />
      <div className="p-4">
        <div className="text-center">
          <strong>{user.name}</strong>
        </div>
        <Divider className="my-2.5!" />
        <CallControls call={props.call} />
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
