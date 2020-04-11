import * as React from "react";
import styled from "styled-components";
import Icon from "./Icon";

const PageLoading = styled.div`
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
`;

export default (props: any) => {
    if (props.loading) {
        return <PageLoading><span><Icon name="spinner" spin /> Loading...</span></PageLoading>;
    }
    return props.children;
};
