import { forwardRef } from "react";
import MuiAvatar, { type AvatarProps as MuiAvatarProps } from "@mui/material/Avatar";
import { Image } from "./image";

export type AvatarProps = MuiAvatarProps;

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(function Avatar(props, ref) {
  return (
    <MuiAvatar
      ref={ref}
      slots={{ img: Image, ...props.slots }}
      {...props}
    />
  );
});
