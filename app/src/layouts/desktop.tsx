import { css } from "@emotion/react";
import type { PropsWithChildren } from "react";
import { Chat as ChatIcon, Tune as SettingsIcon } from "@yacs/ui/icons";
import { Link } from "react-router";

import { active, background, flex, margin, padding, radius, screen, shadow, spacing, text } from "../styles/css";
import { ButtonBase } from "@mui/material";
import { LoadingBarContainer } from "react-top-loading-bar";
import { colors } from "src/theme";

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
  aside: css(flex("column"), background("primary"), text.white),
  link: css(padding(), active({ color: "inherit" }), { display: "inline-block", textDecoration: "none", color: "inherit" }),
};

export function DesktopApp(props: PropsWithChildren) {
  return (
    <LoadingBarContainer props={{ color: colors.primary, height: 2 }}>
      <main css={styles.main}>
        <aside css={styles.aside}>
          <ButtonBase LinkComponent="div">
            <Link to="/" css={styles.link}>
              <ChatIcon />
            </Link>
          </ButtonBase>
          <ButtonBase LinkComponent="div">
            <Link to="/settings" css={styles.link}>
              <SettingsIcon />
            </Link>
          </ButtonBase>
        </aside>
        <div css={[flex.flex(1), { height: "100%", overflowY: "auto" }]}>{props.children}</div>
      </main>
    </LoadingBarContainer>
  );
}
