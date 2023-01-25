import { useMemo } from "react";
import { useSelector } from "../store/hooks";

export function useConversation() {
    function update() {}
    return { update };
}

export function useActiveConversation() {
    const state = useSelector((state) => state.conversation);
    return useMemo(() => state.data.find((x) => state.active), [state]);
}
