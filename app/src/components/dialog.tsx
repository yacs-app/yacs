import { createContext, type ReactNode, useState, useContext, type Dispatch, type SetStateAction } from "react";
import { Dialog, Alert, DialogActions, DialogContent, Button, DialogTitle, CircularProgress } from "@mui/material";
import { errorMessage } from "src/helpers/request";
interface AlertDialogProps {
  open: boolean;
  type?: string;
  title?: string;
  message?: string;
  loading?: boolean;
  error?: string;
  onConfirm?(): void;
  onCancel?(): void;
}
const DialogContext = createContext<[AlertDialogProps, Dispatch<SetStateAction<AlertDialogProps>>]>([] as any);

interface DialogProviderProps {
  children: ReactNode;
}

export function DialogProvider({ children }: DialogProviderProps) {
  const [state, setState] = useState<AlertDialogProps>(() => ({ open: false }));
  return (
    <DialogContext.Provider value={[state, setState]}>
      {children}
      <Dialog maxWidth="xs" open={state.open} onClose={() => {}}>
        {state.title && <DialogTitle>{state.title}</DialogTitle>}
        <DialogContent>{state.message}</DialogContent>
        {state.error && <Alert severity="error">{state.error}</Alert>}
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
              Confirm {state.loading && <CircularProgress color="inherit" size={16} style={{ marginLeft: 4 }} />}
            </Button>
          </DialogActions>
        )}
      </Dialog>
    </DialogContext.Provider>
  );
}

export function useConfirm(title = "Confirmation") {
  const [, setContext] = useContext(DialogContext);

  return (message: string, callback?: () => Promise<void>) => {
    return new Promise<any>((resolve) => {
      async function onConfirm() {
        if (callback) {
          try {
            setContext((x) => ({ ...x, loading: true }));
            const response = await callback();
            setContext((x) => ({ ...x, loading: false, open: false }));
            resolve(response);
          } catch (err) {
            setContext((x) => ({ ...x, loading: false, error: errorMessage(err) }));
          }
          return;
        }
        setContext({ open: false });
        resolve(true);
      }
      function onCancel() {
        setContext({ open: false });
        resolve(false);
      }
      setContext({ open: true, type: "confirm", title, message, onConfirm, onCancel });
    });
  };
}

export function useAlert() {
  const [, setContext] = useContext(DialogContext);
  return (message: string, title = "Confirmation") => {
    return new Promise<boolean>((resolve) => {
      function onConfirm() {
        setContext({ open: false });
        resolve(true);
      }
      setContext({ open: true, type: "alert", title, message, onConfirm });
    });
  };
}
