import React, { forwardRef, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ArrowBack as BackIcon } from "@yacs/ui/icons";
import { IconButton, AppBar, Typography, Toolbar } from "@yacs/ui";

import { main } from "./app.style";
import { Notification } from "src/notification/components/notification";
import { LoadingBarContainer } from "react-top-loading-bar";
import { css } from "@emotion/react";
import { margin } from "src/styles/css";

const styles = {
  menuButton: css(margin.right(2)),
  title: css({
    flexGrow: 1,
  }),
};

export interface AppProps {
  children: React.ReactNode;
  title?: string;
  header?: React.ReactNode;
  className?: string;
  onBack?: () => void;
  action?: ReactNode;
}

const App = forwardRef<HTMLElement, AppProps>(function App(props, ref) {
  const navigate = useNavigate();
  const handleBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate("/", { replace: true });
    }
  };
  const {
    action = (
      <IconButton onClick={props.onBack ?? handleBack} edge="start" css={styles.menuButton} color="inherit" aria-label="menu">
        <BackIcon />
      </IconButton>
    ),
  } = props;

  return (
    <LoadingBarContainer props={{ color: "white", height: 2 }}>
      <section css={[{ label: "app" }, main]} className={props.className} ref={ref}>
        <AppBar position="static">
          <Toolbar>
            {action}
            {props.header ? (
              <div css={{ flexGrow: 1 }}>{props.header}</div>
            ) : (
              <Typography variant="h6" css={styles.title}>
                {props.title}
              </Typography>
            )}
            <Notification />
          </Toolbar>
        </AppBar>
        {props.children}
      </section>
    </LoadingBarContainer>
  );
});

export default React.memo(App);
