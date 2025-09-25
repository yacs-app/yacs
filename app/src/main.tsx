import { createRoot } from "react-dom/client";
import type { App as AppType } from "./app/components/app";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "react-query";

import { store } from "./store";

import { Initialize } from "./app/components/initialize";
import { SocketProvider } from "./socket-listener";
import { ErrorBoundary } from "./error-boundary";
import { StrictMode, type ReactElement } from "react";
import { Global } from "./styles/global";
import { listenEvents } from "./socket-events";
import { getSocket } from "./socket";
import "./styles/main.scss";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 0 },
  },
});

function Providers({ children }: { children: ReactElement }) {
  return (
    <ErrorBoundary>
      <Global />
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

export function renderApp(App: typeof AppType, el: HTMLDivElement) {
  listenEvents(getSocket());
  const root = createRoot(el);
  root.render(
    <StrictMode>
      <Providers>
        <App />
      </Providers>
    </StrictMode>,
  );
}
