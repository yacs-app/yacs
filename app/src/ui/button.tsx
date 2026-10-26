import { Button as MButton, type ButtonProps, CircularProgress } from "@mui/material";

export interface IButtonProps extends ButtonProps {
  loading?: boolean;
}
export function Button({ children, loading, disabled, ...props }: IButtonProps) {
  return (
    <MButton {...props} disabled={loading || disabled}>
      {children}
      {loading && <CircularProgress size={16} thickness={5} className="ml-1" />}
    </MButton>
  );
}
