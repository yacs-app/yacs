import { type HTMLAttributes, useState } from "react";
import { Image as UiImage, type ImageProps as UiImageProps } from "../../components/ui";

interface IImageProps extends UiImageProps {
  imageId: string;
  onLoaded?(path: string): void;
  container?: HTMLAttributes<HTMLDivElement>;
}

export function Image({ imageId, container, onLoaded, onLoad, onError, ...props }: IImageProps) {
  const [failedSrc, setFailedSrc] = useState<typeof props.src>();
  if (props.src && failedSrc === props.src) {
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
        data-image-id={imageId}
        onLoad={(e) => {
          onLoaded?.(e.currentTarget.currentSrc);
          onLoad?.(e);
        }}
        onError={(e) => {
          setFailedSrc(props.src);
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
