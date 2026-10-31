import { useDispatch as useReduxDispatch, useSelector as useReduxSelector } from "react-redux";
import type { AppState, Dispatch } from ".";

export const useDispatch = useReduxDispatch.withTypes<Dispatch>();
export const useSelector = useReduxSelector.withTypes<AppState>();
