import React from "react";
import styled from "@emotion/styled";
import CircularProgress from "@mui/material/CircularProgress";

export const Center = styled.div`
    height: 100%;
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    text-align: center;
`;

interface IProps {
    loading?: boolean;
    children?: any;
    containerStyle?: any;
}

export function Loading(props: IProps) {
    if (!props.children) {
        return (
            <Center style={props.containerStyle}>
                <CircularProgress />
            </Center>
        );
    }
    if (props.loading) {
        return (
            <Center style={props.containerStyle}>
                <CircularProgress />
            </Center>
        );
    }
    return props.children;
}
