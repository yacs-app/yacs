import { TypedUseSelectorHook, useDispatch as useDispatcher, useSelector as selector } from "react-redux";
import { AppState, Dispatch } from ".";

export const useDispatch = () => useDispatcher<Dispatch>();
export const useSelector: TypedUseSelectorHook<AppState> = selector;
