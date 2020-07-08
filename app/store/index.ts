import {
    createStore, combineReducers, applyMiddleware, Action
} from "redux";
import thunk, { ThunkAction } from "redux-thunk";
import conversation from "./conversation/reducer";
import auth from "./auth/reducer";
import notifications from "./notification/reducer";

const rootReducer = combineReducers({
    conversation, auth, notifications
});

const store = createStore(rootReducer, applyMiddleware(thunk));
export type AppState = ReturnType<typeof rootReducer>;
export type Dispatch = typeof store.dispatch;
export type AsyncDispatch<ReturnType = void> = ThunkAction<
  ReturnType,
  AppState,
  unknown,
  Action<string>
>
export default store;
