import { useCallback } from "react";
import { useNavigate } from "react-router";

interface RouterHistoryState {
  idx?: number;
}

export function useSafeBack() {
  const navigate = useNavigate();
  return useCallback(
    (fallback = "/") => {
      const state: RouterHistoryState | null = window.history.state;
      if ((state?.idx ?? 0) > 0) {
        navigate(-1);
      } else {
        navigate(fallback, { replace: true });
      }
    },
    [navigate],
  );
}
