import { cn } from "./cn";

interface IProps {
  children: string;
  className?: string;
}

export function Wait({ children, className }: IProps) {
  return <span className={cn("animate-dots", className)}>{children}</span>;
}
