import React, { useEffect, useMemo } from "react";
import styled from "styled-components";
import { IConversation } from "../../conversation/types";
import { Button, Divider, Modal } from "@material-ui/core";
import Wait from "../../../components/ui/Wait";
import { connect } from "react-redux";
import { AppState } from "../../store";
import * as callAction from "../call.action";
import { ICallState, CallStatus } from "../types";
import Alert from "@material-ui/lab/Alert";
import { timeConverter } from "../../../libs/timer-converter";
import { avatarMale as defaultAvatar } from "../../user/assets";

const Container = styled.div`
    position: absolute;
    background-color: #fff;
    width: 300px;
    &:focus {
        outline: none;
    }
`;

const Content = styled.div`
    padding: 15px;
`;

interface IIncomingCallProps {
    call: ICallState;
}

function IncomingCall(props: IIncomingCallProps) {
    if (props.call.status === CallStatus.CONNECTING) {
        return (
            <>
                <Wait style={{ fontWeight: "bold" }}>Incoming call</Wait>
                <div className="text-right">
                    <Button color="primary" onClick={() => callAction.answer()}>
                        Answer
                    </Button>
                    <Button color="secondary" onClick={() => callAction.cancel()}>
                        Cancel
                    </Button>
                </div>
            </>
        );
    }

    return (
        <>
            <div>{timeConverter(props.call.duration)}</div>
            <div className="text-right">
                <Button color="secondary" onClick={() => callAction.disconnect()}>
                    Disconnect
                </Button>
            </div>
        </>
    );
}

interface IOutgoingCallProps {
    call: ICallState;
}
function OutgoingCall(props: IOutgoingCallProps) {
    if (props.call.status === CallStatus.CONNECTING) {
        return (
            <>
                <Wait style={{ fontWeight: "bold" }}>Calling</Wait>
                <div className="text-right">
                    <Button color="secondary" onClick={() => callAction.cancel()}>
                        Cancel
                    </Button>
                </div>
            </>
        );
    }

    return (
        <>
            <div>{timeConverter(props.call.duration)}</div>
            <div className="text-right">
                <Button color="secondary" onClick={() => callAction.disconnect()}>
                    Disconnect
                </Button>
            </div>
        </>
    );
}

interface IProps {
    conversation: IConversation;
    call: ICallState;
}

function Call(props: IProps) {
    const { conversation } = props;
    const user = conversation.user!;
    useEffect(() => {}, []);
    return (
        <>
            <img alt={user.name} className="full-width" src={user.photo?.large ?? defaultAvatar} />
            <Content>
                <div className="text-center">
                    <strong>{user.name}</strong>
                </div>
                <Divider style={{ margin: "10px 0" }} />
                {props.call.type === "incoming" ? <IncomingCall call={props.call} /> : <OutgoingCall call={props.call} />}
                {props.call.error && <Alert severity="error">{props.call.error}</Alert>}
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
            <Container>
                <Call conversation={conversation} call={call} />
            </Container>
        </Modal>
    );
}

const mapStateToProps = ({ call, conversation }: AppState) => ({
    call,
    conversations: conversation.data
});

export default connect(mapStateToProps)(CallScreen);
