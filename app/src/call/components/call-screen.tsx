import type { ReactNode } from "react";
import type { IUser } from "../../user/types";
import * as callService from "../service";
import { type ICallState, CallStatus } from "../types";
import { timeConverter } from "../../helpers/timer-converter";
import { avatarMale as defaultAvatar } from "../../user/assets";
import { Alert, Avatar, IconButton, Modal, Wait, cn } from "src/components/ui";
import { Call as CallIcon, CallEnd, Mic, MicOff, VolumeUp } from "src/components/icons";
import { useSelector } from "src/store/hooks";

interface CallButtonProps {
  label: string;
  icon: ReactNode;
  className?: string;
  pressed?: boolean;
  onClick: () => void;
}

function CallButton({ label, icon, className, pressed, onClick }: CallButtonProps) {
  return (
    <div className="flex w-18 flex-col items-center gap-1.5">
      <IconButton
        aria-label={label}
        aria-pressed={pressed}
        onClick={onClick}
        className={cn(
          "size-15! transition-colors",
          pressed ? "bg-ink! text-surface! hover:bg-ink/85!" : "bg-ink/10! text-ink! hover:bg-ink/15!",
          className,
        )}
      >
        {icon}
      </IconButton>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}

const hangUpClass = "bg-danger! text-white! hover:bg-danger/85!";
const answerClass = "bg-online! text-white! hover:bg-online/85!";

interface CallControlsProps {
  call: ICallState;
}

function CallControls({ call }: CallControlsProps) {
  if (call.type === "incoming" && call.status === CallStatus.CONNECTING) {
    return (
      <div className="flex justify-around">
        <CallButton label="Decline" icon={<CallEnd />} className={hangUpClass} onClick={() => callService.cancel()} />
        <CallButton label="Answer" icon={<CallIcon />} className={answerClass} onClick={() => callService.answer()} />
      </div>
    );
  }
  return (
    <div className="flex justify-center gap-4">
      <CallButton
        label={call.muted ? "Unmute" : "Mute"}
        icon={call.muted ? <MicOff /> : <Mic />}
        pressed={call.muted}
        onClick={() => callService.toggleMute()}
      />
      {call.audioRoute && (
        <CallButton
          label="Speaker"
          icon={<VolumeUp />}
          pressed={call.audioRoute === "speaker"}
          onClick={() => callService.setAudioRoute(call.audioRoute === "speaker" ? "earpiece" : "speaker")}
        />
      )}
      <CallButton label="End" icon={<CallEnd />} className={hangUpClass} onClick={() => callService.disconnect()} />
    </div>
  );
}

interface CallStatusTextProps {
  call: ICallState;
}

function CallStatusText({ call }: CallStatusTextProps) {
  if (call.status === CallStatus.CONNECTED) {
    return <span className="tabular-nums">{timeConverter(call.duration)}</span>;
  }
  if (call.status === CallStatus.JOINING) {
    return <Wait>Connecting</Wait>;
  }
  return <Wait>{call.type === "incoming" ? "Incoming call" : "Calling"}</Wait>;
}

interface IProps {
  user: IUser;
  call: ICallState;
}

function Call({ user, call }: IProps) {
  const ringing = call.status === CallStatus.CONNECTING && !call.error;
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative">
        {ringing && <span className="absolute inset-0 animate-ping rounded-full bg-primary/25" />}
        <Avatar alt={user.name} src={user.photo?.large ?? defaultAvatar} className="size-28! ring-4 ring-surface" />
      </div>
      <div className="text-center">
        <div className="text-xl font-semibold">{user.name}</div>
        <div className="mt-1 text-sm text-muted">
          <CallStatusText call={call} />
        </div>
      </div>
      {call.error && (
        <Alert severity="error" className="w-full">
          {call.error}
        </Alert>
      )}
      <div className="w-full">
        <CallControls call={call} />
      </div>
    </div>
  );
}

export function CallScreen() {
  const call = useSelector((state) => state.call);
  const user = useSelector((state) => state.conversation.data.find((c) => c._id === call.conversationId)?.user);
  if (!user) {
    return null;
  }
  return (
    <Modal className="flex items-center justify-center p-4" open={call.active}>
      <div className="w-full max-w-80 rounded-3xl bg-surface px-6 pt-10 pb-8 text-ink shadow-xl outline-none">
        <Call user={user} call={call} />
      </div>
    </Modal>
  );
}
