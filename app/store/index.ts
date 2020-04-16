import {createStore, combineReducers, applyMiddleware} from "redux";
import thunk from "redux-thunk";
import conversation from "./conversation/reducer";
import auth from "./auth/reducer";
import notifications from "./notification/reducer";

const rootReducer = combineReducers({
    conversation, auth, notifications
});

export type AppState = ReturnType<typeof rootReducer>;
const store = createStore(rootReducer, applyMiddleware(thunk));
export default store;
