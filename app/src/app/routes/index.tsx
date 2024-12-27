import { useScreen } from "@yacs/hooks";
import { DesktopRoutes } from "./desktop";
import { PhoneRoutes } from "./phone";

export function AppRoutes() {
  const isPhone = useScreen("mobile");
  if (isPhone) {
    return <PhoneRoutes />;
  }
  return <DesktopRoutes />;
}
