import type { ReactNode } from "react";
import {
  Dialog as MaterialDialog,
  Drawer,
  DialogContent,
  DialogActions,
  DialogTitle,
  type DialogProps,
  type DrawerProps,
  type PaperProps,
} from "@mui/material";
import { useScreen } from "../../hooks";

export interface IDialogProps {
  title?: string;
  open: boolean;
  children: ReactNode;
  onClose(): void;
  actions?: ReactNode;
  fullWidth?: boolean;
  dialogProps?: Omit<DialogProps, "open" | "onClose">;
  drawerProps?: Omit<DrawerProps, "open" | "onClose">;
  fullScreen?: boolean;
  paperProps?: PaperProps;
}

export function Dialog({ children, title, actions, dialogProps, drawerProps, paperProps, ...props }: IDialogProps) {
  const isPhone = useScreen("mobile");
  if (isPhone) {
    const { fullWidth: _fullWidth, fullScreen: _fullScreen, ...drawer } = props;
    return (
      <Drawer {...drawerProps} {...drawer} slotProps={{ paper: paperProps }} title={title} anchor="bottom">
        {title && <DialogTitle>{title}</DialogTitle>}
        <div className="px-6 py-2">{children}</div>
        {actions && <div className="px-6 py-2 text-right">{actions}</div>}
      </Drawer>
    );
  }
  return (
    <MaterialDialog {...dialogProps} {...props} slotProps={{ paper: paperProps }}>
      {title && <DialogTitle>{title}</DialogTitle>}
      <DialogContent>{children}</DialogContent>
      {actions && <DialogActions>{actions}</DialogActions>}
    </MaterialDialog>
  );
}
