import {createStore, combineReducers, applyMiddleware} from "redux";
import thunk from "redux-thunk";
import conversation from "./conversation/reducer";
import auth from "./auth/reducer";

const rootReducer = combineReducers({
    conversation, auth
});

export type AppState = ReturnType<typeof rootReducer>;
const store = createStore(rootReducer, applyMiddleware(thunk));
export default store;
