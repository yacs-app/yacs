import { type HTMLAttributes, useState } from "react";
import { Image as UiImage, type ImageProps as UiImageProps } from "../../components/ui";
import { useLocalMedia } from "../use-local-media";

interface IImageProps extends UiImageProps {
  imageId: string;
  conversationId?: string;
  onLoaded?(path: string): void;
  container?: HTMLAttributes<HTMLDivElement>;
}

export function Image({ imageId, conversationId, container, onLoaded, onLoad, onError, src: remote, ...props }: IImageProps) {
  const { source: src, persist } = useLocalMedia(conversationId, imageId, remote);
  const [failedSrc, setFailedSrc] = useState<typeof src>();
  if (src && failedSrc === src) {
    return (
      <div {...container}>
        <ImageError />
      </div>
    );
  }
  return (
    <div {...container}>
      <UiImage
        {...props}
        src={src}
        data-image-id={imageId}
        onLoad={(e) => {
          persist();
          onLoaded?.(e.currentTarget.currentSrc);
          onLoad?.(e);
        }}
        onError={(e) => {
          setFailedSrc(src);
          onError?.(e);
        }}
      />
    </div>
  );
}

function ImageError() {
  return (
    <div className="flex size-62.5 items-center justify-center text-center">
      <div>
        <div className="text-danger">Image not found</div>
        <small className="text-muted">This image might have been deleted or not synced with this device</small>
      </div>
    </div>
  );
}
