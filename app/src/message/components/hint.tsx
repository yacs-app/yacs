import { useState, useEffect, useMemo } from "react";
import { sleep } from "../../helpers/timer";
import type { IMessage } from "../message-types";
import { Reply as ReplyIcon } from "src/components/icons";
import type { TooltipProps } from "src/components/ui";

const REPLY_HINT = "hint:reply";
const SELECT_HINT = "hint:select";
const FILE_HINT = "hint:file";
const IMAGE_HINT = "hint:image";

declare global {
  interface Window {
    clearHint(): void;
  }
}

window.clearHint = () => {
  [REPLY_HINT, SELECT_HINT, FILE_HINT, IMAGE_HINT].forEach((h) => localStorage.removeItem(h));
};

let hasReplyHint = localStorage.getItem(REPLY_HINT) === "1";
let hasSelectHint = localStorage.getItem(SELECT_HINT) === "1";
let hasFiletHint = localStorage.getItem(FILE_HINT) === "1";

function placement(message: IMessage): TooltipProps["placement"] {
  return message.isAuthor ? "top-end" : "top-start";
}

export function useHint(message: IMessage) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (message.type === "info") {
      return;
    }
    if (message.isAuthor) {
      if (hasSelectHint) {
        return;
      }
      timer = setTimeout(() => {
        if (!hasSelectHint) {
          setOpen(true);
          localStorage.setItem(SELECT_HINT, "1");
          hasSelectHint = true;
        }
      }, 2000);
    } else if (!hasReplyHint) {
      timer = setTimeout(() => {
        if (!hasReplyHint) {
          setOpen(true);
          localStorage.setItem(REPLY_HINT, "1");
          hasReplyHint = true;
        }
      }, 2000);
    }

    return () => clearTimeout(timer);
  }, []);

  return {
    open,
    title: message.isAuthor ? (
      "Press and hold to select"
    ) : (
      <>
        <ReplyIcon style={{ fontSize: "1.3em" }} /> Swipe right to reply
      </>
    ),
    placement: placement(message),
    close() {
      setOpen(false);
    },
  };
}

export function useComposerHint() {
  const [open, setOpen] = useState(false);
  const wakeUp = useMemo(
    () => async () => {
      if (hasFiletHint) {
        return;
      }
      await sleep(2000);
      setOpen(true);
      localStorage.setItem(FILE_HINT, "1");
      hasFiletHint = true;
    },
    [],
  );

  useEffect(() => {
    wakeUp();
  }, []);

  return {
    title: "You can share not just feelings but large files",
    open,
    arrow: true,
    placement: "top-start",
    onClose() {
      setOpen(false);
    },
  } as Omit<TooltipProps, "children">;
}
