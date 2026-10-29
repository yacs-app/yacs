import { useState } from "react";
import type { IConversation } from "../../conversation/types";
import Axios from "axios";
import { QRCodeSVG } from "qrcode.react";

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
} from "src/components/ui";

import { ExpandMore as ExpandMoreIcon } from "src/components/icons";

import { SharableText } from "../../helpers/sharable-text";

interface IProps {
  conversation: IConversation;
}

export function AssignCode({ conversation }: IProps) {
  const [code, setCode] = useState(conversation.code);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<false | string>(false);
  const [error, setError] = useState<false | string>(false);
  async function handleSave(e: any) {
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
  }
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
}

function ShareCode({ conversation }: IProps) {
  const [copied, setCopied] = useState(false);
  function handleCopy() {
    setCopied(true);
  }
  const url = new URL(`/~/${conversation?.code}`, location.href);

  return (
    <Center style={{ maxWidth: "100%" }}>
      <div style={{ textAlign: "center", maxWidth: "100%" }}>
        <p style={{ color: "#666" }}>Share this link to your friend / stranger to start conversation.</p>
        <SharableText onCopy={handleCopy} title="YACS Chat" text="Let's chat" url={url.href} />
        {copied && <Alert style={{ marginTop: 10 }}>Link has been copied to your clipboard</Alert>}
        <p className="mt-4 text-sm text-muted">or scan this QR code</p>
        <div className="mt-2 inline-block rounded-xl border border-black/10 bg-white p-3">
          <QRCodeSVG value={url.href} size={168} marginSize={1} title="QR code to connect" />
        </div>
      </div>
    </Center>
  );
}

export function Welcome(props: IProps) {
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
            {}
            <ShareCode conversation={props.conversation} />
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
