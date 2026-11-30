import { useEffect, useMemo, useState } from "react";
import { useSelector } from "src/store/hooks";
import type { IConversation } from "../types";
import { App } from "../../layouts/app";
import { getUserColor, toThumb } from "../../helpers/name";
import { ListItemAvatar, Avatar, List, ListItemText, ListItemButton } from "src/components/ui";
import { sendImage, sendMessage } from "../../message/service";
import { SHARE_CACHE, SHARE_FILE_PREFIX } from "src/share-target";
import { useNavigate, useSearchParams } from "react-router";

interface IConversationProps {
  conversation: IConversation;
  onSelect(): void;
}

function Conversation({ conversation, onSelect }: IConversationProps) {
  const user = conversation.isGroup
    ? { _id: conversation._id, name: conversation.name, avatar: undefined }
    : conversation.user || {
        _id: "0000",
        name: "Not Connected",
        isOnline: false,
      };
  const color = getUserColor(user._id);

  const thumb = useMemo(() => toThumb(user), [user.name]);

  return (
    <ListItemButton onClick={onSelect}>
      <ListItemAvatar>
        <Avatar src={user.avatar} style={{ backgroundColor: color }}>
          {thumb}
        </Avatar>
      </ListItemAvatar>
      <ListItemText primary={user.name} />
    </ListItemButton>
  );
}

/** Text of a share: title, text and link, without repeating any of them. */
function sharedText(params: URLSearchParams) {
  const parts: string[] = [];
  for (const name of ["title", "text", "url"]) {
    const value = params.get(name)?.trim();
    if (value && !parts.some((part) => part.includes(value))) {
      parts.push(value);
    }
  }
  return parts.join("\n");
}

/** Images the service worker parked when they were shared into the app (see sw.ts). */
async function takeSharedFiles(count: number) {
  if (!count || typeof caches === "undefined") {
    return [];
  }
  const cache = await caches.open(SHARE_CACHE);
  const files: File[] = [];
  for (let index = 0; index < count; index++) {
    const response = await cache.match(`${SHARE_FILE_PREFIX}${index}`);
    if (response) {
      const name = decodeURIComponent(response.headers.get("X-File-Name") ?? `shared-${index}`);
      const blob = await response.blob();
      files.push(new File([blob], name, { type: blob.type }));
    }
  }
  return files;
}

async function clearSharedFiles() {
  if (typeof caches !== "undefined") {
    await caches.delete(SHARE_CACHE);
  }
}

export function Share() {
  const conversations = useSelector((state) => state.conversation.data);
  const [searchParams] = useSearchParams();
  const text = sharedText(searchParams);
  const fileCount = Number(searchParams.get("files")) || 0;
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    takeSharedFiles(fileCount)
      .then(setFiles)
      .catch((err) => console.warn("Unable to read shared files", err));
  }, [fileCount]);

  const navigate = useNavigate();
  async function handleSelect(conversation: IConversation) {
    if (text) {
      sendMessage(conversation, { text });
    }
    for (const file of files) {
      sendImage(conversation, file).catch((err) => console.warn("Unable to send shared image", err));
    }
    void clearSharedFiles();
    navigate(`/${conversation._id}`, { replace: true });
  }

  return (
    <App title={files.length ? `Share ${files.length} ${files.length === 1 ? "photo" : "photos"}` : "Share"}>
      <List style={{ flex: "1 1 auto", overflow: "auto" }}>
        {conversations.map((conversation) => (
          <Conversation onSelect={() => handleSelect(conversation)} key={conversation._id} conversation={conversation} />
        ))}
      </List>
    </App>
  );
}
