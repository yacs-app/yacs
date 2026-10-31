import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Alert, Button, TextField } from "src/components/ui";
import { useDispatch } from "src/store/hooks";
import { acceptCode, connect } from "../conversation-service";
import { conversationActions } from "../redux/conversation-slice";

interface ConnectTarget {
  kind: "username" | "code";
  value: string;
}

function parseTarget(input: string): ConnectTarget | null {
  const value = input.trim();
  if (value.startsWith("@")) {
    const username = value.slice(1).toLowerCase();
    return username ? { kind: "username", value: username } : null;
  }
  return value ? { kind: "code", value } : null;
}

function helperText(target: ConnectTarget | null) {
  if (!target) {
    return "Start with @ to find a username, or paste an invite code";
  }
  if (target.kind === "username") {
    return `Connect with @${target.value}`;
  }
  return "Join with this invite code";
}

interface ConnectFormProps {
  onClose(): void;
}

export function ConnectForm({ onClose }: ConnectFormProps) {
  const [input, setInput] = useState("");
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const target = parseTarget(input);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!target || isLoading) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const conversation = target.kind === "username" ? await connect(target.value) : await acceptCode(target.value);
      dispatch(conversationActions.addOrUpdate(conversation));
      onClose();
      navigate(`/${conversation._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} autoComplete="off">
      <TextField
        fullWidth
        autoFocus
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        label="Username or invite code"
        placeholder="@username or invite code"
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          setError(null);
        }}
        helperText={helperText(target)}
      />
      {error && (
        <Alert className="mt-3" severity="error">
          {error}
        </Alert>
      )}
      <div className="mt-4 text-right">
        <Button onClick={onClose} color="secondary">
          Cancel
        </Button>
        <Button loading={isLoading} type="submit" color="primary" disabled={!target}>
          {target?.kind === "code" ? "Join" : "Connect"}
        </Button>
      </div>
    </form>
  );
}
