import { Component, type ErrorInfo, type ReactNode } from "react";
import { Accordion, AccordionDetails, AccordionSummary, Button, Card, CardContent, Center, Typography } from "src/components/ui";
import { ExpandMore } from "src/components/icons";
import { isProduction } from "./config";
interface IState {
  error?: Error;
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
  }

  render() {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }
    return (
      <Center>
        <div className="w-full">
          <Card>
            <CardContent>
              <Center className="h-50">
                <div>
                  <h3>{error.message}</h3>
                  <Button onClick={() => window.location.reload()}>Try again</Button>
                </div>
              </Center>
            </CardContent>
          </Card>
          {!isProduction && (
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Typography>Logs</Typography>
              </AccordionSummary>
              <AccordionDetails className="overflow-auto bg-canvas">
                <pre className="max-w-full whitespace-pre-wrap wrap-break-word">{error.stack}</pre>
              </AccordionDetails>
            </Accordion>
          )}
        </div>
      </Center>
    );
  }
}
