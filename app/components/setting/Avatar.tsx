/* eslint-disable import/no-extraneous-dependencies */
import React, { useState, useRef } from "react";
import { IUser } from "../../store/user/types";
import avatarPlaceholder from "../../assets/avatar-male.webp";
import { useDispatch } from "react-redux";
import { Dispatch } from "../../store";
import Dialog from "@material-ui/core/Drawer";
import { Center } from "../Loading";
import Cropper from "react-cropper";
import fileReader from "../../libs/file-reader";
import { Button } from "@material-ui/core";
import styled from "styled-components";

import "cropperjs/dist/cropper.css";

const Actions = styled.div`
    position: fixed;
    bottom: 10px;
    text-align: right;
    width: 100%;
    right: 50px;
`;

const AvatarPhoto = styled.img`
    border-radius: 50%;
    width: 250px;
    box-shadow: 2px 2px 5px #00000010;
`;

interface IProps {
    user: IUser;
}

export default function Avatar({ user }: IProps) {
    const avatar = user.avatar ?? avatarPlaceholder;
    const [isContainerReady, setContainerReady] = useState(false);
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

    const handleCrop = () => {
        // eslint-disable-next-line no-unused-expressions
        const newAvatar = cropper.current?.getCroppedCanvas().toDataURL("image/jpeg");
        console.log({ newAvatar });
        dispatch({
            type: "@@auth/user/update",
            payload: { avatar: newAvatar }
        });
        handleCancel();
    };

    return (
        <div>
            <input type="file" className="hidden" id="choose-avatar" onChange={handleFile} />
            {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
            <label htmlFor="choose-avatar">
                <AvatarPhoto alt={user.name} src={avatar} />
            </label>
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
                                <Button onClick={handleCrop} variant="contained" color="primary">Save</Button>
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
