/* eslint-disable react/jsx-props-no-spreading */
import React, { useState } from "react";
import { Chip, CircularProgress, IconButton, TextField, Autocomplete, createFilterOptions } from "@mui/material";
import { Add } from "@mui/icons-material";
import styled from "@emotion/styled";

const filter = createFilterOptions<any>();

type Value = string;

export interface TagsProps {
    onChange(value: Value[]): void;
    value: Value[];
    label?: string;
    loading?: boolean;
    options: Value[];
}

const Container = styled.div`
    margin-top: 0.25rem;
`;

const InputContainer = styled.div`
    display: flex;
    align-items: center;
    width: 100%;
    flex-wrap: wrap;
`;

export function Tags(props: TagsProps) {
    const [isAdding, setAdding] = useState(false);
    const handleDelete = (tag: Value) => {
        props.onChange(props.value.filter((x) => x !== tag));
    };
    const handleAdd = (e: any, val: any) => {
        if (!val) {
            return;
        }
        props.onChange([...props.value, val]);
        setAdding(false);
    };

    const handleKeyDown = (e: any) => {
        if (e.key === "Enter") {
            e.preventDefault();
        }
    };
    return (
        <Container>
            {props.label && <div style={{ padding: "0.25rem 0" }}>{props.label}</div>}
            <InputContainer>
                {props.value.map((x) => (
                    <Chip style={{ marginRight: 5, marginBottom: 5 }} key={x} label={x} onDelete={() => handleDelete(x)} />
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
                        placeholder="Value"
                        loading={props.loading}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                fullWidth={false}
                                style={{ minWidth: "10rem" }}
                                autoFocus
                                size="small"
                                onKeyDown={handleKeyDown}
                                placeholder="Value"
                                onBlur={() => setAdding(false)}
                                InputProps={{
                                    ...params.InputProps,
                                    endAdornment: (
                                        <>
                                            {props.loading ? <CircularProgress color="inherit" size={20} /> : null}
                                            {params.InputProps.endAdornment}
                                        </>
                                    ),
                                }}
                            />
                        )}
                    />
                ) : (
                    <IconButton size="small" onClick={() => setAdding(true)}>
                        <Add />
                    </IconButton>
                )}
            </InputContainer>
        </Container>
    );
}
