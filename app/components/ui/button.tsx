/* eslint-disable react/jsx-props-no-spreading */
import React from "react";
import { Button as MButton, ButtonProps, CircularProgress } from "@material-ui/core";
import styled from "styled-components";

const Progress = styled(CircularProgress)`
    margin-left: 0.25rem;
`;

interface IButtonProps extends ButtonProps {
    loading: boolean;
}
export function Button({ children, loading, ...props }: IButtonProps) {
    return (
        <MButton disabled={loading} {...props}>
            {children}
            {loading && <Progress size={16} thickness={5} />}
        </MButton>
    );
}
