import React, { createContext, ReactNode, useState, useContext, Dispatch, SetStateAction } from "react";
import { Dialog, DialogActions, DialogContent, Button, DialogTitle } from "@material-ui/core";
interface AlertDialogProps {
    open: boolean;
    type?: string;
    title?: string;
    message?: string;
    onConfirm?(): void;
    onCancel?(): void;
}
const DialogContext = createContext<[AlertDialogProps, Dispatch<SetStateAction<AlertDialogProps>>]>([] as any);

export function DialogProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<AlertDialogProps>(() => ({ open: false }));
    return (
        <DialogContext.Provider value={[state, setState]}>
            {children}
            <Dialog maxWidth="xs" open={state.open} onClose={() => {}}>
                {state.title && <DialogTitle>{state.title}</DialogTitle>}
                <DialogContent>{state.message}</DialogContent>
                {state.type === "alert" && (
                    <DialogActions>
                        <Button onClick={state.onConfirm}>Ok</Button>
                    </DialogActions>
                )}
                {state.type === "confirm" && (
                    <DialogActions>
                        <Button color="secondary" onClick={state.onCancel}>
                            Cancel
                        </Button>
                        <Button color="primary" onClick={state.onConfirm}>
                            Confirm
                        </Button>
                    </DialogActions>
                )}
            </Dialog>
        </DialogContext.Provider>
    );
}

export function useConfirm() {
    const [, setContext] = useContext(DialogContext);
    return (message: string, title = "Confirmation") => {
        return new Promise<boolean>((resolve) => {
            const onConfirm = () => {
                setContext({ open: false });
                resolve(true);
            };
            const onCancel = () => {
                setContext({ open: false });
                resolve(false);
            };
            setContext({ open: true, type: "confirm", title, message, onConfirm, onCancel });
        });
    };
}

export function useAlert() {
    const [, setContext] = useContext(DialogContext);
    return (message: string, title = "Confirmation") => {
        return new Promise<boolean>((resolve) => {
            const onConfirm = () => {
                setContext({ open: false });
                resolve(true);
            };
            setContext({ open: true, type: "alert", title, message, onConfirm });
        });
    };
}
