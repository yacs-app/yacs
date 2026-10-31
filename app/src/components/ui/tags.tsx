import { useState } from "react";
import { Chip, CircularProgress, IconButton, TextField, Autocomplete, createFilterOptions } from "@mui/material";
import { Add } from "@mui/icons-material";

const filter = createFilterOptions<any>();

type Value = string;

export interface TagsProps {
  onChange(value: Value[]): void;
  value: Value[];
  label?: string;
  placeholder?: string;
  loading?: boolean;
  options: Value[];
}

export function Tags(props: TagsProps) {
  const [isAdding, setAdding] = useState(false);
  function handleDelete(tag: Value) {
    props.onChange(props.value.filter((x) => x !== tag));
  }
  function handleAdd(_e: unknown, val: Value | null) {
    const tag = val?.trim();
    if (!tag) {
      return;
    }
    if (!props.value.includes(tag)) {
      props.onChange([...props.value, tag]);
    }
    setAdding(false);
  }

  function handleKeyDown(e: any) {
    if (e.key === "Enter") {
      e.preventDefault();
    }
  }
  return (
    <div className="mt-1">
      {props.label && <div className="pt-3 pb-2 text-base text-muted">{props.label}</div>}
      <div className="flex w-full flex-wrap items-center gap-1.25">
        {props.value.map((x) => (
          <Chip key={x} label={x} onDelete={() => handleDelete(x)} />
        ))}
        {isAdding || !props.value.length ? (
          <Autocomplete
            filterOptions={(opts, params) => {
              const filtered = filter(opts, params);
              if (params.inputValue !== "") {
                filtered.push(params.inputValue);
              }
              return filtered;
            }}
            freeSolo
            clearOnBlur
            options={props.options}
            onChange={handleAdd}
            loading={props.loading}
            renderInput={(params) => (
              <TextField
                {...params}
                fullWidth={false}
                style={{ minWidth: "10rem" }}
                autoFocus={Boolean(props.value.length)}
                size="small"
                onKeyDown={handleKeyDown}
                placeholder={props.placeholder}
                onBlur={() => setAdding(false)}
                slotProps={{
                  ...params.slotProps,
                  input: {
                    ...params.slotProps.input,
                    endAdornment: (
                      <>
                        {props.loading ? <CircularProgress color="inherit" size={20} /> : null}
                        {params.slotProps.input.endAdornment}
                      </>
                    ),
                  },
                }}
              />
            )}
          />
        ) : (
          <IconButton size="small" onClick={() => setAdding(true)}>
            <Add />
          </IconButton>
        )}
      </div>
    </div>
  );
}
