import { App, type AppProps } from "src/layouts/app";
import { SettingsPage } from "../settings";
import { padding } from "src/styles/css";
import { forwardRef } from "react";

export const SettingsPagePhone = forwardRef<HTMLSelectElement, AppProps>(function SettingsPagePhone(props, ref) {
  return (
    <App title="Settings" {...props} ref={ref}>
      <SettingsPage css={[{ flex: "1 1 auto", overflow: "auto" }, padding(4, 0)]} />
    </App>
  );
});
