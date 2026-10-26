import { forwardRef, useState, type ReactNode } from "react";
import { useScreen } from "src/hooks";
import { useNavigate, useParams } from "react-router";
import { useSelector } from "react-redux";
import { format } from "date-fns";
import type { AppState } from "../../store";
import type { IConversation } from "../types";
import type { IUser } from "../../user/types";
import Group from "./group";
import { App } from "src/layouts/app";
import { ChatNotFound } from "src/message/components/chat-not-found";
import { Avatar, ButtonBase, Dialog, IconButton, Time } from "src/ui";
import {
  CallOutlined as CallIcon,
  Close as CloseIcon,
  DeleteOutlined as DeleteIcon,
  EventOutlined as EventIcon,
  InfoOutlined as AboutIcon,
} from "src/ui/icons";
import { getUserColor, toThumb } from "src/helpers/name";
import { useConfirm } from "src/components/dialog";
import { removeConversation } from "../conversation-service";
import * as call from "src/call/call-service";
import type { ConversationParams } from "src/route-params";

interface ContactProps {
  conversation: IConversation;
  user: IUser;
}

interface SectionProps {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}

interface DetailsLayoutProps {
  title: string;
  onBack(): void;
  children: ReactNode;
}

const card = "overflow-hidden rounded-2xl border border-line bg-surface";

interface ActionProps {
  icon: ReactNode;
  label: string;
  danger?: boolean;
  onClick: () => void;
}

function Section({ icon, label, children }: SectionProps) {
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

function Action({ icon, label, danger, onClick }: ActionProps) {
  return (
    <ButtonBase
      onClick={onClick}
      className={`!flex w-full !justify-start gap-4 !px-5 !py-3.5 text-left text-[15px] hover:bg-canvas ${danger ? "!text-danger" : "text-ink"}`}
    >
      {icon}
      {label}
    </ButtonBase>
  );
}

interface PresenceProps {
  user: IUser;
}

function Presence({ user }: PresenceProps) {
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

function ContactDetails({ conversation, user }: ContactProps) {
  const [viewPhoto, setViewPhoto] = useState(false);
  const navigate = useNavigate();
  const confirm = useConfirm();
  const photo = user.photo?.large;

  function handleDelete() {
    confirm("Conversation will be deleted along with messages from both ends, are you sure?", async () => {
      await removeConversation(conversation);
      navigate("/", { replace: true });
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className={`${card} flex flex-col items-center px-6 pt-8 pb-7 text-center`}>
        <ButtonBase
          disabled={!photo}
          onClick={() => setViewPhoto(true)}
          className="!rounded-full"
          aria-label="View profile photo"
        >
          <Avatar
            src={photo ?? user.avatar}
            alt={user.name}
            style={{ backgroundColor: getUserColor(user._id) }}
            className="!size-32 !text-4xl ring-4 ring-surface shadow-lg"
          >
            {toThumb({ name: user.name })}
          </Avatar>
        </ButtonBase>
        <h2 className="mt-5 text-2xl font-bold tracking-tight text-ink">{user.name}</h2>
        <div className="mt-1 text-sm text-muted">
          <Presence user={user} />
        </div>
      </div>

      <div className={`${card} divide-y divide-line`}>
        {user.about && (
          <Section icon={<AboutIcon fontSize="small" />} label="About">
            {user.about}
          </Section>
        )}
        <Section icon={<EventIcon fontSize="small" />} label="Conversation started">
          {format(conversation.createdAt, "d MMMM yyyy")}
        </Section>
      </div>

      <div className={`${card} divide-y divide-line`}>
        <Action icon={<CallIcon fontSize="small" />} label="Voice call" onClick={() => call.make(conversation._id)} />
        <Action icon={<DeleteIcon fontSize="small" />} label="Delete conversation" danger onClick={handleDelete} />
      </div>

      {photo && (
        <Dialog
          fullScreen
          open={viewPhoto}
          onClose={() => setViewPhoto(false)}
          paperProps={{ className: "!bg-black/90 flex items-center justify-center" }}
        >
          <IconButton onClick={() => setViewPhoto(false)} aria-label="Close photo" className="!fixed right-5 top-5 !text-white">
            <CloseIcon />
          </IconButton>
          <img className="max-h-full max-w-full object-contain" alt={user.name} src={photo} />
        </Dialog>
      )}
    </div>
  );
}

const DetailsLayout = forwardRef<HTMLElement, DetailsLayoutProps>(function DetailsLayout({ title, onBack, children }, ref) {
  const isPhone = useScreen("mobile");
  if (isPhone) {
    return (
      <App ref={ref} title={title} onBack={onBack}>
        <div className="min-h-0 flex-1 overflow-y-auto bg-canvas px-4 py-6">{children}</div>
      </App>
    );
  }
  return (
    <section ref={ref} className="h-full overflow-y-auto bg-canvas">
      <div className="mx-auto w-full max-w-2xl px-4 py-10">
        <h1 className="m-0 mb-6 text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {children}
      </div>
    </section>
  );
});

export const DetailsPage = forwardRef<HTMLElement>(function Details(_props, ref) {
  const params = useParams<ConversationParams>();
  const navigate = useNavigate();
  const conversations = useSelector<AppState, IConversation[]>((state) => state.conversation.data);
  const conversation = conversations.find((c) => c._id === params.conversation);
  const user = useSelector<AppState, IUser>((state) => state.auth.user as IUser);

  function handleBack() {
    navigate(`/${params.conversation}`, { replace: true });
  }

  if (!conversation) {
    return (
      <DetailsLayout ref={ref} title="Details" onBack={handleBack}>
        <ChatNotFound />
      </DetailsLayout>
    );
  }

  if (conversation.isGroup) {
    return (
      <DetailsLayout ref={ref} title={conversation.name || "Group info"} onBack={handleBack}>
        <Group user={user} conversations={conversations} conversation={conversation} />
      </DetailsLayout>
    );
  }

  return (
    <DetailsLayout ref={ref} title="Contact info" onBack={handleBack}>
      {conversation.user ? (
        <ContactDetails conversation={conversation} user={conversation.user} />
      ) : (
        <p className={`${card} m-0 p-6 text-center text-sm text-muted`}>Waiting for someone to accept the invitation.</p>
      )}
    </DetailsLayout>
  );
});
