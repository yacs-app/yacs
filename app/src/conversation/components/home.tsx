import { useState, type ReactNode } from "react";
import { Button, CircularProgress } from "src/components/ui";
import {
  LinkRounded as LinkIcon,
  FolderSharedOutlined as FilesIcon,
  ForumOutlined as ChatIcon,
  EditOutlined as NewChatIcon,
} from "src/components/icons";
import LogoIcon from "../../assets/logo.svg?react";
import { useCreateConversation } from "../conversation-hooks";

interface FeatureProps {
  icon: ReactNode;
  title: string;
  body: string;
}

function Feature({ icon, title, body }: FeatureProps) {
  return (
    <li className="flex items-start gap-4 rounded-2xl border border-line bg-surface p-4 text-left">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-dark">{icon}</span>
      <span>
        <span className="block font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">{body}</span>
      </span>
    </li>
  );
}

export function Home() {
  const createConversation = useCreateConversation();
  const [creating, setCreating] = useState(false);

  async function handleStart() {
    setCreating(true);
    try {
      await createConversation();
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center overflow-auto bg-canvas px-6 pb-28 pt-10 md:pb-10">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-surface shadow-[0_12px_32px_-12px_rgb(13_148_136/0.45)] ring-1 ring-line">
          <LogoIcon className="size-11" />
        </div>
        <h1 className="mb-2 mt-6 text-[28px] font-bold leading-tight tracking-tight text-ink">Talk to anyone, privately.</h1>
        <p className="m-0 text-[15px] leading-relaxed text-muted">
          Chat, call and share files without ever swapping phone numbers. Start a conversation and send the link.
        </p>
        <ul className="m-0 mt-8 flex list-none flex-col gap-3 p-0">
          <Feature
            icon={<LinkIcon />}
            title="Connect with a link"
            body="Every chat gets a shareable invite — no contacts needed."
          />
          <Feature icon={<FilesIcon />} title="Share large files" body="Send files directly, device to device." />
          <Feature icon={<ChatIcon />} title="Chat in real time" body="Typing indicators, read receipts, replies and calls." />
        </ul>
        <Button
          variant="contained"
          size="large"
          onClick={handleStart}
          disabled={creating}
          startIcon={creating ? <CircularProgress size={18} color="inherit" /> : <NewChatIcon />}
          className="mt-8! px-7! py-3!"
        >
          Start a new chat
        </Button>
      </div>
    </div>
  );
}
