import React from "react";
import styled from "styled-components";
import CircularProgress from "@material-ui/core/CircularProgress"; 

const Center = styled.div`
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
    text-align: center;
`;

interface IProps {
    loading: boolean;
    children?: any;
}

export default (props: IProps) => {
    if (props.loading) {
        return (
            <Center>
                <CircularProgress />
            </Center>
        )
    }
    return props.children;
};
