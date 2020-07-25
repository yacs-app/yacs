/* eslint-disable import/no-extraneous-dependencies */
import React, { useState, useRef } from "react";
import { IUser } from "../../store/user/types";
import { useDispatch } from "react-redux";
import { Dispatch } from "../../store";
import Dialog from "@material-ui/core/Drawer";
import Cropper from "react-cropper";
import fileReader from "../../libs/file-reader";
import { Button, IconButton } from "@material-ui/core";
import CircularProgress from "@material-ui/core/CircularProgress";
import styled from "styled-components";
import CloseIcon from "@material-ui/icons/Close";
import "cropperjs/dist/cropper.css";
import Axios from "axios";
import avatarPlaceholder from "../../assets/dummy-profile.png";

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
    background: #fff;
    padding: 5px;
    border-radius: 50%;
    display: inline-block;
    width: 250px;
    height: 250px;
    box-shadow: 2px 2px 5px #00000045;
    .btn-remove {
        position: absolute;
        bottom: -10px;
        box-shadow: 2px 2px 5px rgba(0,0,0,0.2);
        background: #fff;
        left: 50%;
        transform: translateX(-50%);
    }
`;

interface IProps {
    user: IUser;
}

const getCropperBlob = (cropper: Cropper, type: string, quality?: number) => new Promise<Blob | null>((resolve) => {
    const canvas = cropper.getCroppedCanvas({ height: 400, width: 400 });
    canvas.toBlob(resolve, type, quality);
});

export default function Avatar({ user }: IProps) {
    const avatar = user.photo?.large ?? avatarPlaceholder;
    const [isContainerReady, setContainerReady] = useState(false);
    const [isRequesting, setRequesting] = useState(false);
    const [isRemoveRequest, setRemoveRequest] = useState(false);
    const cropper = useRef<Cropper>(null);
    const [isCropping, setIsCropping] = useState(false);
    const [imageUrl, setImageUrl] = useState("");
    const dispatch = useDispatch<Dispatch>();
    const handleFile = async (e: any) => {
        setImageUrl(await fileReader(e.target.files[0]).url());
        setIsCropping(true);
    };

    const handleCancel = () => {
        setIsCropping(false);
    };

    const handleCrop = async () => {
        setRequesting(true);
        const image = await getCropperBlob(cropper.current!, "image/jpeg");
        const form = new FormData();
        form.append("photo", image!, "photo.jpg");
        try {
            const { data: newAvatar } = await Axios.put("/api/profile/avatar", form);
            dispatch({
                type: "@@auth/user/update",
                payload: { photo: newAvatar }
            });
            handleCancel();
        } catch (err) {
            const message = err.response?.data ?? err.message;
            alert(message);
        }
        setRequesting(false);
    };

    const handleRemove = async () => {
        if (!confirm("Are you sure remove profile photo")) {
            return;
        }
        setRemoveRequest(true);
        await Axios.delete("/api/profile/avatar");
        dispatch({
            type: "@@auth/user/update",
            payload: { photo: undefined }
        });
        setRemoveRequest(false);
    };

    return (
        <div>
            <input type="file" accept="image/*" className="hidden" id="choose-avatar" onChange={handleFile} />
            <AvatarContainer>
                {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
                <label htmlFor="choose-avatar">
                    <AvatarPhoto alt={user.name} src={avatar} />
                </label>
                <IconButton size="small" className="btn-remove" onClick={handleRemove}>
                    {isRemoveRequest ? <CircularProgress color="inherit" size={20} /> : <CloseIcon fontSize="small" /> }
                </IconButton>
            </AvatarContainer>
            <Dialog
                anchor="bottom"
                open={isCropping}
                SlideProps={{ onEntered: () => setContainerReady(true), onExited: () => setContainerReady(false) }}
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
                                    {isRequesting && <CircularProgress
                                        color="inherit"
                                        style={{ marginLeft: 4 }}
                                        size={14}
                                    /> }
                                </Button>
                                &nbsp;&nbsp;
                                <Button onClick={handleCancel} variant="contained" color="secondary">Cancel</Button>
                            </Actions>
                        </>
                    )}
                </div>
            </Dialog>
        </div>
    );
}
