import React from "react";
import { render } from "react-dom";
import type AppContainer from "./app/components/AppContainer";
import { setConfig } from "react-hot-loader";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";

import "../libs/notification";
import store from "./store";

import "./conversation/refresh";
import { Initialize } from "./app/components/Initialize";
import { SocketProvider } from "./socket-listener";
import { QueryClient, QueryClientProvider } from "react-query";
import { ErrorBoundary } from "./error-baundary";

setConfig({
    reloadHooks: false,
});

const queryClient = new QueryClient({
    defaultOptions: {
        queries: { retry: 0 },
    },
});

export function renderApp(App: typeof AppContainer, root: HTMLDivElement) {
    render(
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                <Provider store={store}>
                    <SocketProvider>
                        <BrowserRouter>
                            <Initialize>
                                <App />
                            </Initialize>
                        </BrowserRouter>
                    </SocketProvider>
                </Provider>
            </QueryClientProvider>
        </ErrorBoundary>,
        root
    );
}
