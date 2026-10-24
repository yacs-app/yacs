import { forwardRef, useState } from "react";
import { Chat, Heading } from "../components/chat";
import { App } from "../../layouts/app";
import { Center, Alert, AlertTitle } from "src/ui";

import { useSelector } from "src/store/hooks";
import { useParams } from "react-router";
import type { ConversationParams } from "src/route-params";

export const ChatPagePhone = forwardRef<HTMLElement>(function ChatPagePhone({}, ref) {
  const [selected, setSelected] = useState(new Set<string>());
  const params = useParams<ConversationParams>();

  const conversation = useSelector((state) => state.conversation.data.find((x) => x._id === params.conversation));

  const messages = useSelector((state) => conversation && state.message[conversation._id]) ?? [];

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
      action={selected.size ? false : undefined}
      header={
        <Heading
          onClearSelection={handleClearSelection}
          conversation={conversation}
          onSelectAll={handleSelectAll}
          selected={selected}
        />
      }
    >
      <Chat selected={selected} onSelect={handleSelect} conversation={conversation} />
    </App>
  );
});
