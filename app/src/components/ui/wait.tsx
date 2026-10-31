import classnames from "classnames";

interface IProps {
  children: string;
  className?: string;
}

export function Wait({ children, className }: IProps) {
  return <span className={classnames("animate-dots", className)}>{children}</span>;
}
