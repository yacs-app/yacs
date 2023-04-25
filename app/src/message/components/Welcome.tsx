import React, { useState } from "react";
import { IConversation } from "../../conversation/types";
import Axios from "axios";

import {
    Center,
    Typography,
    Button,
    TextField,
    Alert,
    CircularProgress,
    Accordion as ExpansionPanel,
    AccordionDetails as ExpansionPanelDetails,
    AccordionSummary as ExpansionPanelSummary,
} from "ui";

import { ExpandMore as ExpandMoreIcon } from "ui/icons";

import SharableText from "../../../libs/SharableText";
import { useActiveConversation } from "src/conversation/conversation.hooks";
/* eslint-disable react/no-unused-prop-types */
interface IProps {
    conversation: IConversation;
}

export const AssignCode = ({ conversation }: IProps) => {
    const [code, setCode] = useState(conversation.code);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState<false | string>(false);
    const [error, setError] = useState<false | string>(false);
    const handleSave = async (e: any) => {
        e.preventDefault();
        if (!code) {
            return;
        }
        if (loading) {
            return;
        }
        setLoading(true);
        setSuccess(false);
        setError(false);
        try {
            await Axios.put(`/api/conversations/${conversation._id}`, {
                code,
            });
            setSuccess(code);
        } catch (err: any) {
            setError(err.response?.data ?? err.message);
        }
        setLoading(false);
    };
    return (
        <div style={{ flex: 1 }}>
            <form style={{ display: "flex", justifyContent: "space-between" }} onSubmit={handleSave}>
                <TextField
                    label="Set your invitation code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    style={{ flex: 1 }}
                    name="code"
                />
                <Button type="submit" disabled={!code}>
                    Save &nbsp;
                    {loading && <CircularProgress size={16} thickness={4} />}
                </Button>
            </form>
            <br />
            {success && (
                <Alert severity="success">
                    Share your invitation code <strong>{success}</strong> with your friend / stranger to connect
                </Alert>
            )}
            {error && <Alert severity="error">{error}</Alert>}
        </div>
    );
};

const ShareCode = (props: IProps) => {
    const [copied, setCopied] = useState(false);
    const handleCopy = () => {
        setCopied(true);
    };
    const conversation = useActiveConversation();
    const url = new URL(`/~${conversation?.code}`, location.href);

    return (
        <Center style={{ maxWidth: "100%" }}>
            <div style={{ textAlign: "center", maxWidth: "100%" }}>
                <p style={{ color: "#666" }}>Share this link to your friend / stranger to start conversation.</p>
                <SharableText onCopy={handleCopy} title="YACS Chat" text="Let's chat" url={url.href} />
                {copied && <Alert style={{ marginTop: 10 }}>Link has been copied to your clipboard</Alert>}
            </div>
        </Center>
    );
};

export default function Welcome(props: IProps) {
    const [mode, setMode] = useState("link");
    return (
        <div
            style={{
                flex: 0,
                display: "flex",
                justifyContent: "center",
                padding: "15px",
            }}
        >
            <div style={{ width: 600, maxWidth: "100%" }}>
                <ExpansionPanel expanded={mode === "link"} onChange={() => setMode("link")}>
                    <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography>Share link to connect</Typography>
                    </ExpansionPanelSummary>
                    <ExpansionPanelDetails>
                        {/* eslint-disable react/jsx-props-no-spreading */}
                        <ShareCode {...props} />
                    </ExpansionPanelDetails>
                </ExpansionPanel>
                <ExpansionPanel expanded={mode === "code"} onChange={() => setMode("code")}>
                    <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography>Send invitation code instead</Typography>
                    </ExpansionPanelSummary>
                    <ExpansionPanelDetails>
                        <AssignCode {...props} />
                    </ExpansionPanelDetails>
                </ExpansionPanel>
            </div>
        </div>
    );
}
