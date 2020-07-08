import React, { useState, useEffect, useMemo } from "react";
import ReplyIcon from "@material-ui/icons/Reply";
import { IMessage } from "../../store/conversation/types";
import { sleep } from "../../libs/timer";
import type { TooltipProps } from "@material-ui/core/Tooltip";

const REPLY_HINT = "hint:reply";
const SELECT_HINT = "hint:select";
const FILE_HINT = "hint:file";
const IMAGE_HINT = "hint:image";

(window as any).clearHint = () => {
    [REPLY_HINT, SELECT_HINT, FILE_HINT, IMAGE_HINT].forEach((h) => localStorage.removeItem(h));
};

let hasReplyHint = localStorage.getItem(REPLY_HINT) === "1";
let hasSelectHint = localStorage.getItem(SELECT_HINT) === "1";
let hasFiletHint = localStorage.getItem(FILE_HINT) === "1";

export const useHint = (message: IMessage, effect: any[] = []) => {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        let timer: any = null;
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
            "Double tap to select message"
        ) : (
            <>
                <ReplyIcon style={{ fontSize: "1.3em" }} />
                {' '}
                Swipe right to reply
            </>
        ),
        placement: message.isAuthor ? "top-end" : "top-start",
        close() {
            setOpen(false);
        }
    };
};

export const useComposerHint = () => {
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
        []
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
        }
    } as Omit<TooltipProps, "children">;
};
