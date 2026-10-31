import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { Alert, Button, TextField } from "src/components/ui";
import { errorMessage } from "src/helpers/request";
import { useDispatch } from "src/store/hooks";
import { acceptCode, connect } from "../service";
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
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const target = parseTarget(input);
  const submit = useMutation({
    mutationFn: (t: ConnectTarget) => (t.kind === "username" ? connect(t.value) : acceptCode(t.value)),
    onSuccess: (conversation) => {
      dispatch(conversationActions.addOrUpdate(conversation));
      onClose();
      navigate(`/${conversation._id}`);
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!target || submit.isPending) {
      return;
    }
    submit.mutate(target);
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
          if (submit.isError) submit.reset();
        }}
        helperText={helperText(target)}
      />
      {submit.error && (
        <Alert className="mt-3" severity="error">
          {errorMessage(submit.error)}
        </Alert>
      )}
      <div className="mt-4 text-right">
        <Button onClick={onClose} color="secondary">
          Cancel
        </Button>
        <Button loading={submit.isPending} type="submit" color="primary" disabled={!target}>
          {target?.kind === "code" ? "Join" : "Connect"}
        </Button>
      </div>
    </form>
  );
}
