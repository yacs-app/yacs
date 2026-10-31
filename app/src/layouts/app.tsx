import React, { forwardRef, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ArrowBackIosNew as BackIcon } from "src/components/icons";
import { IconButton, AppBar, Toolbar } from "src/components/ui";
import classnames from "classnames";

import { Notification } from "src/notification/components/notification";
import { LoadingBarContainer } from "react-top-loading-bar";
import { colors } from "src/theme";

export interface AppProps {
  children: React.ReactNode;
  title?: string;
  header?: React.ReactNode;
  className?: string;
  onBack?: () => void;
  action?: ReactNode;
}

interface RouterHistoryState {
  idx?: number;
}

export const App = forwardRef<HTMLElement, AppProps>(function App(props, ref) {
  const navigate = useNavigate();
  function handleBack() {
    const state: RouterHistoryState | null = window.history.state;
    if ((state?.idx ?? 0) > 0) {
      navigate(-1);
    } else {
      navigate("/", { replace: true });
    }
  }
  const {
    action = (
      <IconButton onClick={props.onBack ?? handleBack} className="mr-1" aria-label="back">
        <BackIcon fontSize="small" />
      </IconButton>
    ),
  } = props;

  return (
    <LoadingBarContainer props={{ color: colors.primary, height: 2 }}>
      <section className={classnames("absolute inset-0 z-[100] flex flex-col bg-surface", props.className)} ref={ref}>
        <AppBar position="static">
          <Toolbar className="min-h-14 gap-1 px-2">
            {action}
            {props.header ? (
              <div className="min-w-0 flex-1">{props.header}</div>
            ) : (
              <h1 className="m-0 flex-1 truncate text-lg font-bold tracking-tight">{props.title}</h1>
            )}
            <Notification />
          </Toolbar>
        </AppBar>
        {props.children}
      </section>
    </LoadingBarContainer>
  );
});
