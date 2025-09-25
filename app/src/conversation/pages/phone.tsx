import { useState } from "react";
import { App } from "src/layouts/app";
import { ConversationContainer } from "../components/conversation.container";
import { IconButton, InputBase } from "@yacs/ui";
import { Menu as MenuIcon, Close as CloseIcon, Search as SearchIcon } from "@yacs/ui/icons";
import { useNavigate } from "react-router";
import { flex, padding } from "src/styles/css";
import { css } from "@emotion/react";

interface ISearchProps {
  active: boolean;
  onSearch: (text: string) => void;
}

const styles = {
  search: css({
    backgroundColor: "rgba(255,255,255, 0.3)",
    borderRadius: 3,
    flex: 1,
    color: "#fff",
    padding: "2px 15px",
  }),
};

function Search(props: ISearchProps) {
  if (!props.active) {
    return null;
  }
  return <InputBase autoFocus onChange={(e) => props.onSearch(e.target.value)} css={styles.search} placeholder="Search" />;
}

export function ConversationPagePhone() {
  const navigate = useNavigate();
  const [isSearchActive, setSearchActive] = useState(false);
  const [query, setQuery] = useState<string>();
  const handleSearchState = () => {
    if (isSearchActive) {
      setQuery("");
    }
    setSearchActive(!isSearchActive);
  };

  const header = (
    <div css={[flex("justify-between", "items-center")]}>
      {!isSearchActive && <div>YACS</div>}
      <Search active={isSearchActive} onSearch={setQuery} />
      <IconButton onClick={handleSearchState} color="inherit">
        {isSearchActive ? <CloseIcon /> : <SearchIcon />}
      </IconButton>
    </div>
  );

  const action = (
    <IconButton onClick={() => navigate("/settings")} edge="start" css={padding.left(2)} color="inherit" aria-label="menu">
      <MenuIcon />
    </IconButton>
  );

  return (
    <App action={action} header={header}>
      <ConversationContainer query={query} />
    </App>
  );
}
