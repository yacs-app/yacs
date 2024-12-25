import { createRoot } from "react-dom/client";
import type AppContainer from "./app/components/AppContainer";
import { setConfig } from "react-hot-loader";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router";

import "../libs/notification";
import { store } from "./store";

import "./conversation/refresh";
import { Initialize } from "./app/components/Initialize";
import { SocketProvider } from "./socket-listener";
import { QueryClient, QueryClientProvider } from "react-query";
import { ErrorBoundary } from "./error-boundary";
import type { ReactElement } from "react";

setConfig({
    reloadHooks: false,
});

const queryClient = new QueryClient({
    defaultOptions: {
        queries: { retry: 0 },
    },
});

function Providers({ children }: { children: ReactElement }) {
    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                <Provider store={store}>
                    <SocketProvider>
                        <BrowserRouter>
                            <Initialize>{children}</Initialize>
                        </BrowserRouter>
                    </SocketProvider>
                </Provider>
            </QueryClientProvider>
        </ErrorBoundary>
    );
}

export function renderApp(App: typeof AppContainer, el: HTMLDivElement) {
    const root = createRoot(el);
    root.render(
        <Providers>
            <App />
        </Providers>,
    );
}
