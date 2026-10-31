import { createRoot } from "react-dom/client";
import type { App as AppType } from "./app/components/app";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { store } from "./store";

import { Initialize } from "./app/components/initialize";
import { SocketProvider } from "./socket-listener";
import { ErrorBoundary } from "./error-boundary";
import { StrictMode, type ReactElement } from "react";
import { listenEvents } from "./socket-events";
import { getSocket } from "./socket";
import { startBackgroundSync } from "./app/startup";
import { syncViewportToCss } from "./hooks/viewport";
import "@fontsource-variable/plus-jakarta-sans";
import "./styles/main.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 0 },
  },
});

interface ProvidersProps {
  children: ReactElement;
}

function Providers({ children }: ProvidersProps) {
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

export function renderApp(App: typeof AppType, el: HTMLDivElement) {
  listenEvents(getSocket());
  syncViewportToCss();
  const root = createRoot(el);
  root.render(
    <StrictMode>
      <Providers>
        <App />
      </Providers>
    </StrictMode>,
  );
  startBackgroundSync();
}
