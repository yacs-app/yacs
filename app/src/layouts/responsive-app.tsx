import { useScreen } from "@yacs/hooks";
import { Dialog } from "@yacs/ui";
import { forwardRef, type ReactNode } from "react";
import type { AppProps } from "./App";
import App from "./App";

interface DesktopAppProps {
  header: ReactNode;
  children: ReactNode;
  title?: string;
  noControls?: boolean;
  root?: boolean;
  className?: string;
  onSearch?: (query: string) => void;
  onBack?: () => void;
  onCall?: () => void;
}
type ResponsiveAppProps = DesktopAppProps | Omit<AppProps, "notifications">;

export const ResponsiveApp = forwardRef<HTMLElement, ResponsiveAppProps>(function ResponsiveApp(props, ref) {
  const isPhone = useScreen("mobile");
  if (isPhone) {
    return <App {...props} ref={ref} />;
  }
  const { children, onBack, title } = props;
  return (
    <Dialog title={title} onClose={onBack!} open>
      <>{children}</>
    </Dialog>
  );
});
