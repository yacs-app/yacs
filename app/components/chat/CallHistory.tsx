import React from "react";
import CallIcon from "@material-ui/icons/Call";
import { IMessage, MessageStatus } from "../../store/conversation/types";
import styled from "styled-components";
import moment from "moment";
import Wait from "../Wait";
import Message from "./Message";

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
        return (
            <div>
                {moment.duration(message.size ?? 0 * 1000).humanize()}
            </div>
        );
    default:
        return null;
    }
};

export default function CallHistory(props: ICallHistoryProps) {
    const { message } = props;
    return (
        <div>
            <CallIcon />
            <div>
                {renderStatus(message)}
            </div>
        </div>
    );
}
