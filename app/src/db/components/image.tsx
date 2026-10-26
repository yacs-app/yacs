import { type HTMLAttributes, type ImgHTMLAttributes, useState } from "react";

interface IImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  imageId: string;
  onLoaded?(path: string): void;
  container?: HTMLAttributes<HTMLDivElement>;
}

export function Image({ imageId, container, onLoaded, ...props }: IImageProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (props.src && failedSrc === props.src) {
    return (
      <div {...container}>
        <ImageError />
      </div>
    );
  }
  return (
    <div {...container}>
      <img
        {...props}
        data-image-id={imageId}
        onLoad={(e) => onLoaded?.(e.currentTarget.currentSrc)}
        onError={() => setFailedSrc(props.src)}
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
