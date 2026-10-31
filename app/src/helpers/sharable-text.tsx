import classnames from "classnames";
import { useRef } from "react";
import { documentCopy } from "./document-copy";
import { IconButton } from "src/components/ui";

import { Share as ShareIcon, FileCopy as CopyIcon } from "src/components/icons";

interface IProps {
  title: string;
  text: string;
  url?: string;
  className?: string;
  onCopy?: () => void;
}

export function SharableText(props: IProps) {
  const container = useRef<HTMLElement>(null);
  function handleCopy() {
    if (!container.current || !documentCopy(container.current)) {
      return;
    }
    if (props.onCopy) {
      props.onCopy();
    }
  }

  const share = "share" in navigator;
  async function handleShare() {
    const shareData = {
      title: props.title,
      text: props.text,
      url: props.url,
    };
    if (navigator.share) {
      await navigator.share(shareData).catch((_) => {});
    }
  }

  return (
    <div
      className={classnames(
        "flex items-center rounded-[20px] border border-dashed border-current pr-1.25 pl-2.5 text-primary [&_.MuiSvgIcon-root]:text-[1em] [&_button]:p-1.25!",
        props.className,
      )}
    >
      <span ref={container} onClick={handleCopy} className="flex-1 overflow-x-auto">
        {props.url ?? props.text}
      </span>
      {share ? (
        <IconButton size="small" color="inherit" onClick={handleShare}>
          <ShareIcon />
        </IconButton>
      ) : (
        <IconButton size="small" color="inherit" onClick={handleCopy}>
          <CopyIcon />
        </IconButton>
      )}
    </div>
  );
}
