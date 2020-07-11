import React, { useEffect, useMemo } from "react";
import styled from "styled-components";
import { IConversation } from "../../store/conversation/types";
import { Button, Divider, Modal } from "@material-ui/core";
import Wait from "../Wait";
import defaultAvatar from "../../assets/avatar-male.webp";
import { connect } from "react-redux";
import { AppState } from "../../store";
import * as callAction from "../../store/call/action";
import { ICallState } from "../../store/call/types";

const Container = styled.div`
    position: absolute;
    background-color: #fff;
    width: 300px;
`;

const Content = styled.div`
    padding: 15px;
`;

interface IProps {
    conversation: IConversation;
    call: ICallState;
}

function IncomingCall() {
    return (
        <>
            <Wait style={{ fontWeight: "bold" }}>Calling</Wait>
            <div className="text-right">
                <Button color="primary">Answer</Button>
                <Button color="secondary" onClick={() => callAction.cancel()}>Cancel</Button>
            </div>
        </>
    );
}

function OutgoingCall() {
    return (
        <>
            <Wait style={{ fontWeight: "bold" }}>Calling</Wait>
            <div className="text-right">
                <Button color="primary">Answer</Button>
                <Button color="secondary" onClick={() => callAction.cancel()}>Cancel</Button>
            </div>
        </>
    );
}

function Call(props: IProps) {
    const { conversation } = props;
    const user = conversation.user!;
    useEffect(() => {
    }, []);
    return (
        <>
            <img alt={user.name} className="full-width" src={user.photo?.large ?? defaultAvatar} />
            <Content>
                <div className="text-center">
                    <strong>{user.name}</strong>
                </div>
                <Divider style={{ margin: "10px 0" }} />
                { props.call.type === "incoming" ? <IncomingCall /> : <OutgoingCall /> }
            </Content>
        </>
    );
}

interface ICallScreenProps {
    call: ICallState;
    conversations: IConversation[];
}
function CallScreen(props: ICallScreenProps) {
    const { call, conversations } = props;
    const conversation = useMemo(() => {
        const c = conversations.find((newC) => newC._id === call.conversationId);
        return c!;
    }, [call.conversationId]);

    return (
        <Modal className="row center middle" open={call.active}>
            <Container><Call conversation={conversation} call={call} /></Container>
        </Modal>
    );
}

const mapStateToProps = ({ call, conversation }: AppState) => ({
    call, conversations: conversation.data
});

export default connect(mapStateToProps)(CallScreen);
