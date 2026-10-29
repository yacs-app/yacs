import { useRef } from "react";
import Cropper, { type ReactCropperElement } from "react-cropper";
import "cropperjs/dist/cropper.css";
import { Button, CircularProgress } from "src/components/ui";

export interface AvatarCropperProps {
  src: string;
  saving: boolean;
  onSave: (image: Blob) => void;
  onCancel: () => void;
}

function toBlob(element: ReactCropperElement | null, type: string) {
  if (!element) {
    throw new Error("Something went wrong");
  }
  return new Promise<Blob | null>((resolve) => {
    element.cropper.getCroppedCanvas({ height: 400, width: 400 }).toBlob(resolve, type);
  });
}

export function AvatarCropper({ src, saving, onSave, onCancel }: AvatarCropperProps) {
  const cropper = useRef<ReactCropperElement>(null);

  async function handleSave() {
    const image = await toBlob(cropper.current, "image/jpeg");
    if (image) {
      onSave(image);
    }
  }

  return (
    <div className="flex h-[min(560px,85vh)] flex-col">
      <Cropper
        className="min-h-0 flex-1"
        dragMode="move"
        cropBoxResizable={false}
        cropBoxMovable={false}
        aspectRatio={1}
        ref={cropper}
        src={src}
      />
      <div className="flex justify-end gap-2 p-4">
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          onClick={handleSave}
          disabled={saving}
          variant="contained"
          startIcon={saving ? <CircularProgress color="inherit" size={14} /> : undefined}
        >
          Save
        </Button>
      </div>
    </div>
  );
}
