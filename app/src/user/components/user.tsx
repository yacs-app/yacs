import { useState, type HTMLProps } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import { m } from "framer-motion";
import axios from "axios";
import { App } from "src/layouts/app";
import { Alert, Avatar, Button, ButtonBase, Dialog, IconButton, Image, Loading } from "src/components/ui";
import {
  ChatRounded as ChatIcon,
  Close as CloseIcon,
  InfoOutlined as AboutIcon,
  PersonOffOutlined as UnavailableIcon,
  SellOutlined as LabelIcon,
} from "src/components/icons";
import type { IPhoto } from "src/user/types";
import { useConnect } from "src/conversation/hooks";
import { Presence, ProfileSection, profileCard } from "src/components/profile";
import { EmptyState } from "src/components/empty-state";
import { getUserColor, toThumb } from "src/helpers/name";
import { errorMessage } from "src/helpers/request";
import type { UserParams } from "src/route-params";

interface PublicProfile {
  _id: string;
  name: string;
  lastSeen: string;
  isOnline?: boolean;
  about?: string;
  label?: string[];
  photo?: IPhoto;
}

async function fetchUser(id: string) {
  const { data } = await axios.get<PublicProfile>(`/api/users/${id}`);
  return data;
}

function UserContent(props: HTMLProps<HTMLDivElement>) {
  const params = useParams<UserParams>();
  const {
    data: user,
    isPending,
    error,
  } = useQuery({
    queryKey: ["user", params.user],
    queryFn: () => fetchUser(params.user!),
    enabled: Boolean(params.user),
  });

  return (
    <div {...props}>
      <div className="mx-auto w-full px-4 py-6 md:py-10">
        <header className="mb-6 hidden md:block">
          <h1 className="m-0 text-2xl font-bold tracking-tight text-ink">Profile</h1>
          <p className="m-0 mt-1 text-sm text-muted">Someone nearby who is open to a chat.</p>
        </header>
        {error ? <Unavailable /> : isPending ? <Loading /> : <UserDetail user={user} />}
      </div>
    </div>
  );
}

export function UserPageDesktop() {
  return <UserContent className="h-full overflow-auto bg-canvas" />;
}

export function UserPage() {
  return (
    <App title="Profile">
      <UserContent className="min-h-0 flex-1 overflow-auto bg-canvas" />
    </App>
  );
}

function Unavailable() {
  return (
    <EmptyState
      className={profileCard}
      icon={<UnavailableIcon />}
      title="Profile unavailable"
      description="This person may have turned off discovery or left."
    />
  );
}

interface UserDetailProps {
  user: PublicProfile;
}

function UserDetail({ user }: UserDetailProps) {
  const connect = useConnect();
  const [viewPhoto, setViewPhoto] = useState(false);
  const photo = user.photo?.large;
  const labels = user.label ?? [];

  return (
    <m.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="flex flex-col gap-4"
    >
      <div className={`${profileCard} relative flex flex-col items-center px-6 pt-10 pb-6 text-center`}>
        <div className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-primary-soft to-transparent" aria-hidden />
        <ButtonBase
          disabled={!photo}
          onClick={() => setViewPhoto(true)}
          className="rounded-full!"
          aria-label="View profile photo"
        >
          <Avatar
            src={photo}
            alt={user.name}
            style={{ backgroundColor: getUserColor(user._id) }}
            className="size-32! text-4xl! ring-4 ring-surface shadow-lg"
          >
            {toThumb({ name: user.name })}
          </Avatar>
        </ButtonBase>
        <h2 className="relative mt-5 mb-0 text-2xl font-bold tracking-tight text-ink">{user.name}</h2>
        <div className="mt-1 text-sm text-muted">
          <Presence user={user} />
        </div>
        <Button
          variant="contained"
          size="large"
          loading={connect.isPending}
          startIcon={<ChatIcon />}
          onClick={() => connect.mutate(user._id)}
          className="mt-6! w-full max-w-xs py-3!"
        >
          Message
        </Button>
        {connect.error && (
          <Alert severity="error" className="mt-4 w-full text-left">
            {errorMessage(connect.error)}
          </Alert>
        )}
      </div>

      {(user.about || labels.length > 0) && (
        <div className={`${profileCard} divide-y divide-line`}>
          {user.about && (
            <ProfileSection icon={<AboutIcon fontSize="small" />} label="About">
              {user.about}
            </ProfileSection>
          )}
          {labels.length > 0 && (
            <ProfileSection icon={<LabelIcon fontSize="small" />} label="Interests">
              <div className="mt-1 flex flex-wrap gap-2">
                {labels.map((label) => (
                  <span key={label} className="rounded-full bg-primary-soft px-3 py-1 text-[13px] font-medium text-primary-dark">
                    {label}
                  </span>
                ))}
              </div>
            </ProfileSection>
          )}
        </div>
      )}

      {photo && (
        <Dialog
          fullScreen
          open={viewPhoto}
          onClose={() => setViewPhoto(false)}
          paperProps={{ className: "bg-black/90! flex items-center justify-center" }}
        >
          <IconButton onClick={() => setViewPhoto(false)} aria-label="Close photo" className="fixed! right-5 top-5 text-white!">
            <CloseIcon />
          </IconButton>
          <Image className="max-h-full max-w-full object-contain" alt={user.name} src={photo} />
        </Dialog>
      )}
    </m.div>
  );
}
