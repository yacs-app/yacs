import { combineReducers, type Action } from "redux";
import { configureStore } from "@reduxjs/toolkit";
import { type ThunkAction } from "redux-thunk";
import conversation from "../conversation/conversation.reducer";
import auth from "../auth/auth.reducer";
import notifications from "../notification/notification.reducer";
import call from "../call/call.reducer";
import download from "../download/reducer";
import message from "../message/message.reducer";

const rootReducer = combineReducers({
  conversation,
  auth,
  message,
  notifications,
  call,
  download,
});
const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({ serializableCheck: false }),
});
export type AppState = ReturnType<typeof rootReducer>;
export type Dispatch = typeof store.dispatch;
export type AsyncDispatch<ReturnType = void> = ThunkAction<ReturnType, AppState, unknown, Action<string>>;
export { store };
