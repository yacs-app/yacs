import type { ReactNode } from "react";
import { Time } from "src/components/ui";

export const profileCard = "overflow-hidden rounded-2xl border border-line bg-surface";

interface ProfileSectionProps {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}

export function ProfileSection({ icon, label, children }: ProfileSectionProps) {
  return (
    <div className="flex gap-4 px-5 py-4">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
        <div className="mt-1 whitespace-pre-wrap wrap-break-word text-[15px] text-ink">{children}</div>
      </div>
    </div>
  );
}

interface PresenceUser {
  isOnline?: boolean;
  lastSeen?: Date | string;
}

interface PresenceProps {
  user: PresenceUser;
}

export function Presence({ user }: PresenceProps) {
  if (user.isOnline) {
    return <span className="font-medium text-online">Online</span>;
  }
  if (!user.lastSeen) {
    return null;
  }
  return (
    <>
      Last seen <Time value={user.lastSeen} />
    </>
  );
}
