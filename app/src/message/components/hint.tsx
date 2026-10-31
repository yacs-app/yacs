import { useState, useEffect, useRef } from "react";
import { sleep } from "@yacs/utils/time";
import type { IMessage } from "../message-types";
import { Reply as ReplyIcon } from "src/components/icons";
import type { TooltipProps } from "src/components/ui";

const REPLY_HINT = "hint:reply";
const SELECT_HINT = "hint:select";
const FILE_HINT = "hint:file";
const HINTS = [REPLY_HINT, SELECT_HINT, FILE_HINT];

const HINT_DELAY = 2000;
const HINT_DURATION = 4000;

declare global {
  interface Window {
    clearHint(): void;
  }
}

const seen = new Set(HINTS.filter((hint) => localStorage.getItem(hint) === "1"));
const claimed = new Set<string>();
let queue = Promise.resolve();

window.clearHint = () => {
  HINTS.forEach((hint) => localStorage.removeItem(hint));
  seen.clear();
};

function schedule(key: string, show: () => void, hide: () => void) {
  let isCancelled = false;
  let cancel = () => {};
  const cancelled = new Promise<void>((resolve) => {
    cancel = resolve;
  });
  const wait = (ms: number) => Promise.race([sleep(ms), cancelled]);
  queue = queue.then(async () => {
    if (isCancelled) return;
    await wait(HINT_DELAY);
    if (isCancelled || seen.has(key)) return;
    seen.add(key);
    localStorage.setItem(key, "1");
    show();
    await wait(HINT_DURATION);
    hide();
  });
  return () => {
    isCancelled = true;
    cancel();
  };
}

function useOneTimeHint(key: string, enabled: boolean) {
  const [open, setOpen] = useState(false);
  const dismissRef = useRef(() => {});
  useEffect(() => {
    if (!enabled || seen.has(key) || claimed.has(key)) {
      return;
    }
    claimed.add(key);
    const dismiss = schedule(
      key,
      () => setOpen(true),
      () => setOpen(false),
    );
    dismissRef.current = dismiss;
    return () => {
      dismiss();
      claimed.delete(key);
    };
  }, [key, enabled]);

  function close() {
    dismissRef.current();
    setOpen(false);
  }

  return [open, close] as const;
}

export function useHint(message: IMessage) {
  const key = message.isAuthor ? SELECT_HINT : REPLY_HINT;
  const [open, close] = useOneTimeHint(key, message.type !== "info");
  const placement: TooltipProps["placement"] = message.isAuthor ? "top-end" : "top-start";

  return {
    open,
    title: message.isAuthor ? (
      "Press and hold to select"
    ) : (
      <>
        <ReplyIcon style={{ fontSize: "1.3em" }} /> Swipe right to reply
      </>
    ),
    placement,
    close,
  };
}

export function useComposerHint(): Omit<TooltipProps, "children"> {
  const [open, close] = useOneTimeHint(FILE_HINT, true);
  return {
    title: "You can share not just feelings but large files",
    open,
    arrow: true,
    placement: "top-start",
    onClose: close,
  };
}
