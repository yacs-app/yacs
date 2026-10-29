import { InputBase } from "src/components/ui";
import { SearchRounded as SearchIcon } from "src/components/icons";

interface SearchFieldProps {
  value?: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}

export function SearchField({ value, onChange, autoFocus }: SearchFieldProps) {
  return (
    <label className="flex h-10 items-center gap-2 rounded-xl bg-canvas px-3 text-muted transition-shadow focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/40">
      <SearchIcon fontSize="small" />
      <InputBase
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search conversations"
        className="flex-1 text-sm! text-ink!"
        inputProps={{ "aria-label": "Search conversations" }}
      />
    </label>
  );
}
