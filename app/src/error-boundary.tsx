import { Component, useState, type ErrorInfo, type ReactNode } from "react";
import { StyledEngineProvider } from "@mui/material/styles";
import { Button, ThemeProvider } from "src/components/ui";
import { ContentCopyRounded, ErrorOutlineRounded, ExpandMoreRounded, HomeRounded, RefreshRounded } from "src/components/icons";
import { theme } from "./theme";
import { isProduction } from "./config";

interface IState {
  error?: Error;
  componentStack?: string;
}

interface IProps {
  children: ReactNode;
}

export class ErrorBoundary extends Component<IProps, IState> {
  state: IState = {};

  static getDerivedStateFromError(error: Error): IState {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error({ error, errorInfo });
    this.setState({ componentStack: errorInfo.componentStack ?? undefined });
  }

  render() {
    const { error, componentStack } = this.state;
    if (!error) {
      return this.props.children;
    }
    // This sits outside App's ThemeProvider, which unmounts with the crashed tree,
    // so the fallback brings its own theme to keep the app's colours and fonts.
    return (
      <StyledEngineProvider enableCssLayer>
        <ThemeProvider theme={theme}>
          <ErrorPage error={error} componentStack={componentStack} />
        </ThemeProvider>
      </StyledEngineProvider>
    );
  }
}

interface ErrorPageProps {
  error: Error;
  componentStack?: string;
}

function ErrorPage({ error, componentStack }: ErrorPageProps) {
  return (
    <main className="flex min-h-full items-center justify-center bg-canvas px-4 py-10 font-sans">
      <div className="w-full max-w-md">
        <section className="rounded-2xl border border-line bg-surface px-6 py-10 text-center shadow-sm">
          <div className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-danger/10 text-danger">
            <ErrorOutlineRounded />
          </div>
          <h1 className="m-0 text-lg font-bold tracking-tight text-ink">Something went wrong</h1>
          <p className="m-0 mx-auto mt-2 max-w-xs text-sm text-muted">
            The app hit an unexpected error. Reloading usually fixes it — your messages are safe.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <Button variant="contained" startIcon={<RefreshRounded />} onClick={() => window.location.reload()}>
              Reload
            </Button>
            <Button startIcon={<HomeRounded />} onClick={() => window.location.assign("/")}>
              Go home
            </Button>
          </div>
        </section>
        {!isProduction && <ErrorDetails error={error} componentStack={componentStack} />}
      </div>
    </main>
  );
}

function ErrorDetails({ error, componentStack }: ErrorPageProps) {
  const [copied, setCopied] = useState(false);
  const report = [error.stack ?? `${error.name}: ${error.message}`, componentStack && `Component stack:${componentStack}`]
    .filter(Boolean)
    .join("\n\n");

  function copy() {
    navigator.clipboard
      .writeText(report)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => undefined);
  }

  return (
    <details className="group mt-3 overflow-hidden rounded-2xl border border-line bg-surface text-left">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-ink select-none [&::-webkit-details-marker]:hidden">
        <ExpandMoreRounded fontSize="small" className="-rotate-90 text-muted transition-transform group-open:rotate-0" />
        <span className="min-w-0 flex-1 truncate">
          {error.name}: <span className="font-normal text-muted">{error.message}</span>
        </span>
        <span className="rounded-md bg-canvas px-1.5 py-0.5 text-[11px] font-medium text-muted">dev</span>
      </summary>
      <div className="relative border-t border-line bg-canvas">
        <Button size="small" startIcon={<ContentCopyRounded fontSize="small" />} onClick={copy} className="absolute! top-2 right-2">
          {copied ? "Copied" : "Copy"}
        </Button>
        <pre className="m-0 max-h-80 overflow-auto p-4 pt-11 font-mono text-xs leading-relaxed whitespace-pre-wrap text-ink wrap-anywhere">
          {report}
        </pre>
      </div>
    </details>
  );
}
