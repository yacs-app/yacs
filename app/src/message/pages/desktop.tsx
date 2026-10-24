import { useState } from "react";
import { Chat, Heading } from "../components/chat";
import { Center, Alert, AlertTitle } from "src/ui";

import { useSelector } from "src/store/hooks";
import { useParams } from "react-router";
import type { ConversationParams } from "src/route-params";

export function ChatPageDesktop() {
  const [selected, setSelected] = useState(new Set<string>());
  const params = useParams<ConversationParams>();

  const conversation = useSelector((state) => state.conversation.data.find((x) => x._id === params.conversation));

  const messages = useSelector((state) => (conversation ? (state.message[conversation._id] ?? []) : []));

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
      <div>
        <Center>
          <Alert style={{ textAlign: "left" }} severity="error">
            <AlertTitle>Chat not found.</AlertTitle>
          </Alert>
        </Center>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-16 flex-none items-center border-b border-line bg-surface px-3">
        <div className="min-w-0 flex-1">
          <Heading
            onClearSelection={handleClearSelection}
            conversation={conversation}
            onSelectAll={handleSelectAll}
            selected={selected}
          />
        </div>
      </header>
      <Chat selected={selected} onSelect={handleSelect} conversation={conversation} />
    </div>
  );
}
