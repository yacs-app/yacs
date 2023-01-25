import React from "react";
import styled from "@emotion/styled";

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
export function AlertCenter(props: IProps) {
    if (props.centered) {
        return (
            <Center>
                <Error>
                    &nbsp;
                    {props.message}
                </Error>
            </Center>
        );
    }
    return <Error>{props.message}</Error>;
}
