import { combineReducers, type Action } from "redux";
import { configureStore } from "@reduxjs/toolkit";
import { type ThunkAction } from "redux-thunk";
import { authReducer } from "../auth/auth-reducer";
import { notificationReducer } from "../notification/notification.reducer";
import { callReducer } from "../call/call-reducer";
import { downloadReducer } from "../download/reducer";
import { conversationReducer } from "src/conversation/redux/conversation-slice";
import { messageSlice } from "src/message/redux/message-slice";
import { messagePersistence } from "src/message/redux/message-persistence";

const rootReducer = combineReducers({
  conversation: conversationReducer,
  message: messageSlice.reducer,
  auth: authReducer,
  notifications: notificationReducer,
  call: callReducer,
  download: downloadReducer,
});
const store = configureStore({
  reducer: rootReducer,
  devTools: true,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({ serializableCheck: false }).prepend(messagePersistence.middleware),
});
export type AppState = ReturnType<typeof rootReducer>;
export type Dispatch = typeof store.dispatch;
export type AsyncDispatch<ReturnType = void> = ThunkAction<ReturnType, AppState, unknown, Action<string>>;
export { store };
