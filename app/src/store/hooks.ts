import { type TypedUseSelectorHook, useDispatch as useDispatcher, useSelector as selector } from "react-redux";
import type { AppState, Dispatch } from ".";

export function useDispatch() {
  return useDispatcher<Dispatch>();
}
export const useSelector: TypedUseSelectorHook<AppState> = selector;
