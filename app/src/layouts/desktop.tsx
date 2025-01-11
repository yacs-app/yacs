import { css } from "@emotion/react";
import type { PropsWithChildren } from "react";
import { Chat as ChatIcon, Tune as SettingsIcon } from "@yacs/ui/icons";
import { Link } from "react-router";

import { active, background, flex, margin, padding, radius, screen, shadow, spacing, text } from "../styles/css";
import { ButtonBase } from "@mui/material";

const styles = {
  main: css(
    { height: "100%" },
    flex(),
    background.white,
    screen("2xl", radius(), shadow(), margin.x("auto"), margin.y(4), {
      maxWidth: 1536,
      height: `calc(100% - ${spacing(8)})`,
      overflow: "hidden",
    }),
  ),
  aside: css(flex("column", "justify-between"), background("primary"), text.white),
  link: css(padding(), active({ color: "inherit" }), { display: "inline-block", textDecoration: "none", color: "inherit" }),
};

export function DesktopApp(props: PropsWithChildren) {
  return (
    <main css={styles.main}>
      <aside css={styles.aside}>
        <div>
          <ButtonBase LinkComponent="div">
            <Link to="/" css={styles.link}>
              <ChatIcon />
            </Link>
          </ButtonBase>
        </div>
        <div>
          <ButtonBase LinkComponent="div">
            <Link to="/settings" css={styles.link}>
              <SettingsIcon />
            </Link>
          </ButtonBase>
        </div>
      </aside>
      <div css={flex.flex(1)}>{props.children}</div>
    </main>
  );
}
