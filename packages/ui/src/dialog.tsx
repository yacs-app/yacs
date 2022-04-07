import React, { ReactNode } from "react";
import { Dialog as MaterialDialog, Drawer, DialogContent, DialogActions, DialogTitle } from "@mui/material";
import { useScreen } from "hooks";

export interface IDialogProps {
    title?: string;
    open: boolean;
    children: ReactNode;
    onClose(): void;
    actions?: ReactNode;
}

export function Dialog({ children, title, actions, ...props }: IDialogProps) {
    const isPhone = useScreen("mobile");
    if (isPhone) {
        return (
            <Drawer {...props} title={title} anchor="bottom">
                {title && <DialogTitle>{title}</DialogTitle>}
                <div style={{ padding: "1rem" }}>{children}</div>
            </Drawer>
        );
    }
    return (
        <MaterialDialog {...props}>
            {title && <DialogTitle>{title}</DialogTitle>}
            <DialogContent>{children}</DialogContent>
            {actions && <DialogActions>{actions}</DialogActions>}
        </MaterialDialog>
    );
}
