import React from "react";
import styled from "styled-components";
import CircularProgress from "@material-ui/core/CircularProgress"; 

export const Center = styled.div`
	height: calc(100% - 64px);
    display: flex;
    flex: 1;
	align-items: center;
	justify-content: center;
    text-align: center;
`;

interface IProps {
    loading?: boolean;
    children?: any;
}

export default (props: IProps) => {
    if (!props.children) {
        return (
            <Center>
                <CircularProgress />
            </Center>
        )
    }
    if (props.loading) {
        return (
            <Center>
                <CircularProgress />
            </Center>
        )
    }
    return props.children;
};
