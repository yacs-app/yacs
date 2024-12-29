import { useScreen } from "@yacs/hooks";
import { Dialog } from "@yacs/ui";
import type { ReactNode } from "react";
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
export function ResponsiveApp(props: ResponsiveAppProps) {
  const isPhone = useScreen("mobile");
  if (isPhone) {
    return <App {...props} />;
  }
  const { children, onBack, title } = props;
  return (
    <Dialog title={title} onClose={onBack!} open>
      <>{children}</>
    </Dialog>
  );
}
