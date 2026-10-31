import { useState, type ChangeEvent } from "react";
import type { IUser } from "../user/types";
import { useDispatch } from "src/store/hooks";
import { Drawer as Dialog, IconButton, Image } from "src/components/ui";
import { Close as CloseIcon, PhotoCameraRounded as CameraIcon } from "src/components/icons";
import { fileReader } from "../helpers/file-reader";
import Axios from "axios";
import avatarPlaceholder from "../../src/user/assets/dummy-profile.png";
import { useConfirm } from "../components/dialog";
import { componentLoader } from "../components/component-loader";

const AvatarCropper = componentLoader(() => import("./avatar-cropper").then((module) => module.AvatarCropper));

interface IProps {
  user: IUser;
}

export function Avatar({ user }: IProps) {
  const avatar = user.photo?.large ?? avatarPlaceholder;
  const [isRequesting, setRequesting] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const dispatch = useDispatch();
  const confirm = useConfirm();
  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) {
      return;
    }
    setImageUrl(await fileReader(file).url());
    setIsCropping(true);
  }

  function handleCancel() {
    setIsCropping(false);
  }

  async function handleSave(image: Blob) {
    setRequesting(true);
    try {
      const form = new FormData();
      form.append("photo", image, "photo.jpg");
      const { data: newAvatar } = await Axios.put("/api/profile/avatar", form);
      dispatch({
        type: "@@auth/user/update",
        payload: { photo: newAvatar },
      });
      handleCancel();
    } catch (err: any) {
      const message = err.response?.data ?? err.message;
      alert(message);
    }
    setRequesting(false);
  }

  async function handleRemove() {
    confirm("Are you sure remove profile photo", async () => {
      await Axios.delete("/api/profile/avatar").catch((err) => {
        throw err.response?.data ? new Error(err.response.data.message ?? err.response.data) : err;
      });
      dispatch({
        type: "@@auth/user/update",
        payload: { photo: undefined },
      });
    });
  }

  return (
    <div>
      <input type="file" accept="image/*" className="hidden" id="choose-avatar" onChange={handleFile} />
      <div className="relative inline-block size-32 rounded-full bg-surface p-1 shadow-[0_0_0_2px_var(--color-primary-soft),0_12px_28px_-12px_rgb(15_23_42/0.35)]">
        <label htmlFor="choose-avatar" className="block size-full cursor-pointer">
          <Image className="size-full rounded-full object-cover" alt={user.name} src={avatar} />
        </label>
        <label
          htmlFor="choose-avatar"
          aria-label="Change profile photo"
          className="absolute right-1 bottom-1 grid size-7 cursor-pointer place-items-center rounded-full bg-primary text-white ring-2 ring-surface transition-colors hover:bg-primary-dark"
        >
          <CameraIcon className="text-[15px]!" />
        </label>
        {user.photo && (
          <IconButton
            aria-label="Remove profile photo"
            onClick={handleRemove}
            className="absolute! top-1 right-1 size-7! bg-surface! p-0! text-muted! ring-2 ring-surface shadow-[0_2px_8px_rgb(15_23_42/0.2)] hover:text-danger!"
          >
            <CloseIcon className="text-[15px]!" />
          </IconButton>
        )}
      </div>
      <Dialog anchor="bottom" open={isCropping} onClose={handleCancel}>
        {isCropping && <AvatarCropper src={imageUrl} saving={isRequesting} onSave={handleSave} onCancel={handleCancel} />}
      </Dialog>
    </div>
  );
}
