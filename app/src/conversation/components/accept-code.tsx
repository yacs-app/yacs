import { useState } from "react";
import { Alert, Button, TextField } from "src/components/ui";
import { useNavigate } from "react-router";
import { useAcceptCode } from "../conversation-hooks";

interface IProps {
  onClose(): void;
}
export function AcceptCode(props: IProps) {
  const [code, setCode] = useState("");
  const [accept, isLoading, error] = useAcceptCode();
  const history = useNavigate();

  async function handleAccept(e: any) {
    e.preventDefault();
    if (isLoading) {
      return;
    }
    const conversation = await accept(code);
    if (conversation) {
      history(`/${conversation._id}`);
      props.onClose();
    }
  }

  return (
    <form onSubmit={handleAccept} autoComplete="off">
      <TextField
        autoComplete="off"
        autoFocus
        label="Do you have invitation code ?"
        onChange={(e) => setCode(e.target.value)}
        value={code}
        style={{ width: "100%" }}
        placeholder="Enter your invitation code"
      />
      <div style={{ paddingTop: 10, color: "#666", fontSize: "0.9em" }}>
        Type <strong>Help</strong> to talk to the developer.
      </div>
      {error && (
        <Alert style={{ marginTop: 10 }} severity="error">
          {error}
        </Alert>
      )}
      <br />
      <div className="text-right">
        <Button onClick={props.onClose} color="secondary">
          Cancel
        </Button>
        <Button loading={isLoading} type="submit" color="primary" disabled={!code}>
          Accept
        </Button>
      </div>
    </form>
  );
}
