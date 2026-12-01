import { useState } from "react";
import { useSelector, useDispatch } from "src/store/hooks";
import * as authAction from "../auth/action";
import { Alert, AlertTitle, Button, Image, Switch } from "src/components/ui";
import * as serviceWorker from "../service-worker-register";
import imgAllowHint from "../../src/notification/assets/allow-notification-hint.png";
import { Types, UPDATE_USER } from "../auth/types";
import type { INotificationSetting, IProfile } from "../profile/types";
import { serviceWorkerEnabled } from "src/config";

const NO_NOTIFICATIONS: INotificationSetting = { message: false, online: false, accept: false };

interface RowProps {
  title: string;
  description: string;
  checked?: boolean;
  onToggle(): void;
}

function Row({ title, description, checked, onToggle }: RowProps) {
  return (
    <div className="flex items-center justify-between border-b border-line py-3.75 last:border-b-0">
      <div>
        <strong>{title}</strong>
        <div className="text-xs text-muted">{description}</div>
      </div>
      <Switch checked={Boolean(checked)} onChange={onToggle} />
    </div>
  );
}

function getDefaultPermission(): NotificationPermission {
  if (typeof Notification === "undefined") {
    return "denied";
  }
  return Notification.permission;
}

interface IProps {
  user: IProfile;
}

export function Notifications({ user }: IProps) {
  const dispatch = useDispatch();
  const [permission, setPermission] = useState(getDefaultPermission());
  const [isEnabling, setIsEnable] = useState(false);
  const device = useSelector((state) => state.auth.device!);

  if (!user) {
    return null;
  }

  if (!serviceWorkerEnabled) {
    return (
      <Alert severity="info">
        <AlertTitle>Unavailable in development</AlertTitle>
        Push notifications need the service worker, which only runs in production builds.
      </Alert>
    );
  }

  if (typeof Notification === "undefined" || !serviceWorker.isPushAvailable()) {
    return <Alert severity="error">Notification is not supported in your browser.</Alert>;
  }

  function handleReload() {
    location.reload();
  }
  async function handleRequestPermission() {
    if (isEnabling) {
      return;
    }
    setIsEnable(true);
    try {
      const p = await Notification.requestPermission();
      if (p === "granted") {
        const notificationSetting = await serviceWorker.subscribe(false);
        if (notificationSetting) {
          dispatch({
            type: UPDATE_USER,
            payload: { notificationSetting },
          });
          dispatch({ type: Types.UPDATE_DEVICE, payload: { notification: true } });
        }
      }
      setPermission(p);
    } finally {
      setIsEnable(false);
    }
  }

  if (permission === "default") {
    return (
      <div>
        <Alert
          severity="info"
          action={
            <Button color="inherit" loading={isEnabling} onClick={handleRequestPermission}>
              ENABLE
            </Button>
          }
        >
          Notification is not enabled, enable now
        </Alert>
        <blockquote>Don&apos;t worry, you will get only notification what you need and can be disabled anytime.</blockquote>
      </div>
    );
  }

  if (permission === "denied") {
    return (
      <div>
        <h4>Allow notification</h4>
        <Alert severity="error">Notification permission is denied, you need allow in your browser setting</Alert>
        <br />
        <div>
          <b>How to allow: </b>
        </div>
        <Image src={imgAllowHint} alt="Allow notification hint" placeholder={false} />
      </div>
    );
  }
  const nSetting = user?.notificationSetting;
  if (!device?.notification) {
    return (
      <Alert
        severity="warning"
        action={
          <Button onClick={handleReload} color="inherit">
            Reload
          </Button>
        }
      >
        <AlertTitle>Something wrong.</AlertTitle>
        This device is not subscribed to notifications yet. Try reloading the page.
      </Alert>
    );
  }

  function handleUpdate(setting: Partial<INotificationSetting>) {
    dispatch(authAction.updateNotificationSetting(setting, { ...NO_NOTIFICATIONS, ...nSetting, ...setting }));
  }
  return (
    <div>
      <Row
        title="Message"
        description="When new message received"
        checked={nSetting?.message}
        onToggle={() => handleUpdate({ message: !nSetting?.message })}
      />
      <Row
        title="Accept"
        description="When your conversation request has been accepted"
        checked={nSetting?.accept}
        onToggle={() => handleUpdate({ accept: !nSetting?.accept })}
      />
      <Row
        title="Online"
        description="When connection is online"
        checked={nSetting?.online}
        onToggle={() => handleUpdate({ online: !nSetting?.online })}
      />
    </div>
  );
}
