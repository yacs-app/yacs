import React from "react";
import styled from "styled-components";
import Icon from "./Icon";

interface IProps {
    message: string;
    centered?: boolean;
}

const Center = styled.div`
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
`;

const Error = styled.div`
    color: red;
`;
export default (props: IProps) => {
    if (props.centered) {
        return (
            <Center>
                <Error>
                    <Icon name="times-circle" />
                    &nbsp;
                    {props.message}
                </Error>
            </Center>
        );
    }
    return (
        <Error>
            <Icon name="cross" />
            {props.message}
        </Error>
    );
};
