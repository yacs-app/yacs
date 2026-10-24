import { useState, useRef } from "react";
import type { IUser } from "../user/types";
import { useDispatch } from "react-redux";
import type { Dispatch } from "../store";
import { Drawer as Dialog, Button, IconButton, CircularProgress } from "src/ui";
import { Close as CloseIcon } from "src/ui/icons";
import Cropper from "react-cropper";
import { fileReader } from "../helpers/file-reader";
import styled from "@emotion/styled";
import "cropperjs/dist/cropper.css";
import Axios from "axios";
import avatarPlaceholder from "../../src/user/assets/dummy-profile.png";
import { useConfirm } from "../components/dialog";

const Actions = styled.div`
  position: fixed;
  bottom: 10px;
  text-align: right;
  width: 100%;
  right: 50px;
`;

const AvatarPhoto = styled.img`
  width: 100%;
  border-radius: 50%;
`;

const AvatarContainer = styled.div`
  position: relative;
  background: var(--mui-palette-background-paper);
  padding: 4px;
  border-radius: 50%;
  display: inline-block;
  width: 128px;
  height: 128px;
  box-shadow:
    0 0 0 2px var(--mui-palette-primary-light),
    0 12px 28px -12px rgb(15 23 42 / 0.35);
  .btn-remove {
    position: absolute;
    bottom: -6px;
    right: -2px;
    box-shadow: 0 2px 8px rgb(15 23 42 / 0.2);
    background: var(--mui-palette-background-paper);
  }
`;

interface IProps {
  user: IUser;
}

function getCropperBlob(element: any | undefined, type: string, quality?: number) {
  if (!element) {
    throw new Error("Something went wrong");
  }
  const cropper: Cropper = element.cropper;
  return new Promise<Blob | null>((resolve) => {
    const canvas = cropper.getCroppedCanvas({ height: 400, width: 400 });
    canvas.toBlob(resolve, type, quality);
  });
}

export function Avatar({ user }: IProps) {
  const avatar = user.photo?.large ?? avatarPlaceholder;
  const [isContainerReady, setContainerReady] = useState(false);
  const [isRequesting, setRequesting] = useState(false);
  const cropper = useRef<HTMLImageElement>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const dispatch = useDispatch<Dispatch>();
  const confirm = useConfirm();
  async function handleFile(e: any) {
    setImageUrl(await fileReader(e.target.files[0]).url());
    setIsCropping(true);
  }

  function handleCancel() {
    setIsCropping(false);
  }

  async function handleCrop() {
    setRequesting(true);
    try {
      const image = await getCropperBlob(cropper.current, "image/jpeg");
      const form = new FormData();
      form.append("photo", image!, "photo.jpg");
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
      <AvatarContainer>
        <label htmlFor="choose-avatar">
          <AvatarPhoto alt={user.name} src={avatar} />
        </label>
        <IconButton size="small" className="btn-remove" onClick={handleRemove}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </AvatarContainer>
      <Dialog
        anchor="bottom"
        open={isCropping}
        slotProps={{
          transition: { onEntered: () => setContainerReady(true), onExited: () => setContainerReady(false) },
        }}
        onClose={() => setIsCropping(false)}
      >
        <div style={{ height: 500, width: "100%" }}>
          {isContainerReady && (
            <>
              <Cropper
                style={{ height: "100%" }}
                dragMode="move"
                cropBoxResizable={false}
                cropBoxMovable={false}
                aspectRatio={1}
                ref={cropper}
                src={imageUrl}
              />
              <Actions>
                <Button onClick={handleCrop} variant="contained" color="primary">
                  Save
                  {isRequesting && <CircularProgress color="inherit" style={{ marginLeft: 4 }} size={14} />}
                </Button>
                &nbsp;&nbsp;
                <Button onClick={handleCancel} variant="contained" color="secondary">
                  Cancel
                </Button>
              </Actions>
            </>
          )}
        </div>
      </Dialog>
    </div>
  );
}
