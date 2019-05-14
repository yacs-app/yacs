import {createStore, combineReducers, applyMiddleware} from "redux";
import thunk from "redux-thunk";
import conversation from "./conversation/reducer";

const rootReducer = combineReducers({
    conversation
});

export type AppState = ReturnType<typeof rootReducer>;
export default createStore(rootReducer, applyMiddleware(thunk));
