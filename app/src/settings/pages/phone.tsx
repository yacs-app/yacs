import App from "src/layouts/App";
import { SettingsPage } from "../settings";
import { padding } from "src/styles/css";

export function SettingsPagePhone() {
  return (
    <App title="Settings">
      <SettingsPage css={[{ flex: "1 1 auto", overflow: "auto" }, padding(4, 0)]} />
    </App>
  );
}
