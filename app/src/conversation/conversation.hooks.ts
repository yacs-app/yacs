import { useMemo } from "react";
import { useRouteMatch } from "react-router-dom";
import { useSelector } from "../store/hooks";

export function useConversation() {
    function update() {}
    return { update };
}

export function useActiveConversation() {
    const matched = useRouteMatch<{ conversation: string }>();
    const conversations = useSelector((state) => state.conversation.data);
    return useMemo(() => conversations.find((x) => x._id === matched.params.conversation), [conversations]);
}
