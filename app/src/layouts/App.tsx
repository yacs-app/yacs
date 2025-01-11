import React, { useState, useMemo, forwardRef } from "react";
import makeStyles from "@mui/styles/makeStyles";
import { useNavigate } from "react-router";
import {
  Close as CloseIcon,
  Call as CallIcon,
  Search as SearchIcon,
  ArrowBack as BackIcon,
  Menu as MenuIcon,
} from "@yacs/ui/icons";
import { IconButton, AppBar, InputBase, Typography, Toolbar } from "@yacs/ui";

import "./app.scss";
import { main } from "./app.css";
import { Notification } from "src/notification/components/notification";

interface ISearchProps {
  active: boolean;
  onSearch: (text: string) => void;
}

const styles = {
  search: {
    backgroundColor: "rgba(255,255,255, 0.3)",
    borderRadius: 3,
    flex: 1,
    color: "#fff",
    padding: "2px 15px",
  },
};
function Search(props: ISearchProps) {
  if (!props.active) {
    return null;
  }
  return <InputBase autoFocus onChange={(e) => props.onSearch(e.target.value)} style={styles.search} placeholder="Search" />;
}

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
  noControls?: boolean;
  root?: boolean;
  className?: string;
  onSearch?: (query: string) => void;
  onBack?: () => void;
  onCall?: () => void;
}

const App = forwardRef<HTMLElement, AppProps>(function App(props, ref) {
  const [isSearchActive, setSearchActive] = useState(false);
  const history = useNavigate();
  const classes = useStyles();

  const handleBack = () => {
    history("/", { replace: true });
  };

  const btnAction = useMemo(() => {
    if (props.noControls) {
      return null;
    }
    if (props.root) {
      return (
        <IconButton
          onClick={() => history("/settings")}
          edge="start"
          className={classes.menuButton}
          color="inherit"
          aria-label="menu"
        >
          <MenuIcon />
        </IconButton>
      );
    }

    return (
      <IconButton
        onClick={props.onBack ?? handleBack}
        edge="start"
        className={classes.menuButton}
        color="inherit"
        aria-label="menu"
      >
        <BackIcon />
      </IconButton>
    );
  }, []);

  const handleSearchState = () => {
    if (isSearchActive) {
      props.onSearch!("");
    }
    setSearchActive(!isSearchActive);
  };
  return (
    <section css={main} className={props.className} ref={ref}>
      <AppBar position="static">
        <Toolbar>
          {btnAction}
          {!isSearchActive &&
            (props.header ? (
              <div className={classes.title}>{props.header}</div>
            ) : (
              <Typography variant="h6" className={classes.title}>
                {props.title}
              </Typography>
            ))}
          <Search active={isSearchActive} onSearch={props.onSearch!} />
          {props.onSearch && (
            <IconButton onClick={handleSearchState} color="inherit">
              {isSearchActive ? <CloseIcon /> : <SearchIcon />}
            </IconButton>
          )}
          {props.onCall && (
            <IconButton onClick={props.onCall} color="inherit">
              <CallIcon />
            </IconButton>
          )}
          <Notification />
        </Toolbar>
      </AppBar>
      {props.children}
    </section>
  );
});

export default React.memo(App);
