import type { CSSProperties, HTMLProps, ReactNode } from "react";
import classnames from "classnames";
import CircularProgress from "@mui/material/CircularProgress";

export function Center({ className, ...props }: HTMLProps<HTMLDivElement>) {
  return <div className={classnames("flex h-full flex-1 items-center justify-center text-center", className)} {...props} />;
}

interface IProps {
  loading?: boolean;
  children?: ReactNode;
  containerStyle?: CSSProperties;
}

export function Loading(props: IProps) {
  if (!props.children || props.loading) {
    return (
      <Center style={props.containerStyle}>
        <CircularProgress />
      </Center>
    );
  }
  return props.children;
}
