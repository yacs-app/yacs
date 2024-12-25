import { useMemo, useState } from "react";
import { useParams } from "react-router";
import { useDispatch, useSelector } from "../store/hooks";
import { acceptCode, connect as connectUser } from "./conversation.service";
import { Types } from "./types";

export function useConversation() {
    function update() {}
    return { update };
}

export function useActiveConversation() {
    const matched = useParams<{ conversation: string }>();
    const conversations = useSelector((state) => state.conversation.data);
    return useMemo(() => conversations.find((x) => x._id === matched.conversation), [conversations]);
}

export function useAcceptCode() {
    const dispatch = useDispatch();
    const [isLoading, setLoading] = useState(false);
    async function accept(code: string) {
        setLoading(true);
        const conversation = await acceptCode(code);
        dispatch({ type: Types.ADD, payload: conversation });
        setLoading(false);
        return conversation;
    }
    return [accept, isLoading] as const;
}

export function useConnect() {
    const dispatch = useDispatch();
    const [isLoading, setLoading] = useState(false);
    async function connect(user: string) {
        setLoading(true);
        const conversation = await connectUser(user).finally(() => {
            setLoading(false);
        });
        dispatch({ type: Types.ADD_OR_UPDATE, payload: conversation });
        return conversation;
    }
    return [connect, isLoading] as const;
}
