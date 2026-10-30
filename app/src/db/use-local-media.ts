import { useEffect, useState } from "react";
import { cacheRemoteMedia, getLocalMedia } from "./media-store";

export type MediaSource = string | Blob;

interface LocalMediaState {
  key?: string;
  blob?: Blob | null;
}

export interface LocalMedia {
  source?: MediaSource;
  persist(): void;
}

export function useLocalMedia(conversationId?: string, mediaKey?: string, remote?: MediaSource): LocalMedia {
  const [local, setLocal] = useState<LocalMediaState>({});

  useEffect(() => {
    if (!mediaKey) {
      return;
    }
    let active = true;
    getLocalMedia(mediaKey).then((blob) => {
      if (active) {
        setLocal({ key: mediaKey, blob: blob ?? null });
      }
    });
    return () => {
      active = false;
    };
  }, [mediaKey]);

  const isResolved = local.key === mediaKey;

  function persist() {
    if (isResolved && local.blob === null && conversationId && mediaKey && typeof remote === "string") {
      void cacheRemoteMedia(conversationId, mediaKey, remote);
    }
  }

  if (remote instanceof Blob || !mediaKey) {
    return { source: remote, persist };
  }
  if (!isResolved) {
    return { source: undefined, persist };
  }
  return { source: local.blob ?? remote, persist };
}
