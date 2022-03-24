import React from "react";
import CallIcon from "@material-ui/icons/Call";
import styled from "styled-components";
import { timeConverter } from "../../../libs/timer-converter";
import { IMessage } from "../../message/message.interface";
import { MessageStatus } from "../../message/types";

interface ICallHistoryProps {
    message: IMessage;
}

const Missed = styled.span`
    color: red;
`;

const renderStatus = (message: IMessage) => {
    switch (message.status) {
        case MessageStatus.SENT:
            return <Missed>Missed</Missed>;
        case MessageStatus.ACCEPTED:
            return <div>{timeConverter(message.size)}</div>;
        default:
            return null;
    }
};

export default function CallHistory(props: ICallHistoryProps) {
    const { message } = props;
    return (
        <div>
            <CallIcon />
            <div>{renderStatus(message)}</div>
        </div>
    );
}
