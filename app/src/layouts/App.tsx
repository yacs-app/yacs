import React, { forwardRef, type ReactNode } from "react";
import makeStyles from "@mui/styles/makeStyles";
import { useNavigate } from "react-router";
import { ArrowBack as BackIcon } from "@yacs/ui/icons";
import { IconButton, AppBar, Typography, Toolbar } from "@yacs/ui";

import { main } from "./app.css";
import { Notification } from "src/notification/components/notification";
import { LoadingBarContainer } from "react-top-loading-bar";

const useStyles = makeStyles((theme: any) => ({
  root: {
    flexGrow: 1,
  },
  menuButton: {
    marginRight: theme.spacing(2),
  },
  title: {
    flexGrow: 1,
  },
}));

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
  const classes = useStyles();
  const handleBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate("/", { replace: true });
    }
  };
  const {
    action = (
      <IconButton
        onClick={props.onBack ?? handleBack}
        edge="start"
        className={classes.menuButton}
        color="inherit"
        aria-label="menu"
      >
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
              <Typography variant="h6" className={classes.title}>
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
