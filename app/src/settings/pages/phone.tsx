import { App, type AppProps } from "src/layouts/app";
import { SettingsPage } from "../settings";
import { forwardRef } from "react";

export const SettingsPagePhone = forwardRef<HTMLSelectElement, AppProps>(function SettingsPagePhone(props, ref) {
  return (
    <App title="Settings" {...props} ref={ref}>
      <SettingsPage className="min-h-0 flex-1 overflow-auto bg-canvas" />
    </App>
  );
});
