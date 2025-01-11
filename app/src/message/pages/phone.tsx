import { forwardRef, useState } from "react";
import Chat, { Heading } from "../components/Chat";
import App from "../../layouts/App";
import { Center, Alert, AlertTitle } from "@yacs/ui";

import * as call from "../../call/call.action";
import { useSelector } from "src/store/hooks";
import { useParams } from "react-router";

export const ChatPagePhone = forwardRef<HTMLElement>(function ChatPagePhone({}, ref) {
  const [selected, setSelected] = useState(new Set<string>());
  const params = useParams<{ conversation: string }>();

  const conversation = useSelector((state) => state.conversation.data.find((x) => x._id === params.conversation))!;

  const messages = useSelector((state) => state.message[conversation._id] ?? []);

  function handleClearSelection() {
    setSelected(new Set());
  }

  function handleSelectAll() {
    const d = new Set<string>();
    messages.forEach((m) => {
      if (m.type === "info") {
        return;
      }
      d.add(m._id!);
    });
    setSelected(d);
  }

  function handleSelect(id: string, isSelected: boolean) {
    if (!isSelected) {
      const d = new Set(selected);
      d.delete(id);
      setSelected(d);
    } else {
      const d = new Set(selected);
      d.add(id);
      setSelected(d);
    }
  }

  function handleCall() {
    call.make(conversation?._id!);
  }

  if (!conversation) {
    return (
      <App ref={ref}>
        <Center>
          <Alert style={{ textAlign: "left" }} severity="error">
            <AlertTitle>Chat not found.</AlertTitle>
          </Alert>
        </Center>
      </App>
    );
  }

  return (
    <App
      ref={ref}
      noControls={Boolean(selected.size)}
      header={
        <Heading
          onClearSelection={handleClearSelection}
          conversation={conversation}
          onSelectAll={handleSelectAll}
          selected={selected}
        />
      }
      onCall={conversation.isGroup ? undefined : handleCall}
    >
      <Chat selected={selected} onSelect={handleSelect} conversation={conversation} />
    </App>
  );
});
