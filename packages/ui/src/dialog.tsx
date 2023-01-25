import React, { ReactNode } from "react";
import {
    Dialog as MaterialDialog,
    Drawer,
    DialogContent,
    DialogActions,
    DialogTitle,
    DialogProps,
    DrawerProps,
    Button,
} from "@mui/material";
import { useScreen } from "hooks";

import styled from "@emotion/styled";

const Container = styled.div`
    padding: 0.5rem 1.5rem;
`;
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
    PaperProps?: DialogProps["PaperProps"];
}

export function Dialog({ children, title, actions, dialogProps, drawerProps, ...props }: IDialogProps) {
    const isPhone = useScreen("mobile");
    if (isPhone) {
        return (
            <Drawer {...drawerProps} {...props} title={title} anchor="bottom">
                {title && <DialogTitle>{title}</DialogTitle>}
                <Container>{children}</Container>
                {actions && <Container style={{ textAlign: "right" }}>{actions}</Container>}
            </Drawer>
        );
    }
    return (
        <MaterialDialog {...dialogProps} {...props}>
            {title && <DialogTitle>{title}</DialogTitle>}
            <DialogContent>{children}</DialogContent>
            {actions && <DialogActions>{actions}</DialogActions>}
        </MaterialDialog>
    );
}
