import { css } from "@emotion/react";
import React, { Component, ReactNode } from "react";
import { Accordion, AccordionDetails, AccordionSummary, Button, Card, CardContent, Center, Typography } from "ui";
import { ExpandMore } from "ui/icons";
interface IState {
    hasError: boolean;
    error?: Error;
}
interface IProps {
    children: ReactNode;
}
export class ErrorBoundary extends Component<IProps, IState> {
    state: IState = { hasError: false };

    static getDerivedStateFromError(error: Error) {
        console.error({ error });
        // Update state so the next render will show the fallback UI.
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: any) {
        console.error({ error, errorInfo });
        if (process.env.NODE_ENV !== "production") {
            throw error;
        }
        // You can also log the error to an error reporting service
        this.setState({ error });
    }

    render() {
        if (this.state.hasError && this.state.error) {
            return (
                <Center>
                    <div
                        css={css`
                            width: 100%;
                        `}
                    >
                        <Card>
                            <CardContent>
                                <Center
                                    css={css`
                                        height: 200px;
                                    `}
                                >
                                    <div>
                                        <h3>{this.state.error.message}</h3>
                                        <Button onClick={() => window.location.reload()}>Try again</Button>
                                    </div>
                                </Center>
                            </CardContent>
                        </Card>
                        <Accordion>
                            <AccordionSummary expandIcon={<ExpandMore />}>
                                <Typography>Logs</Typography>
                            </AccordionSummary>
                            <AccordionDetails
                                css={css`
                                    background: #f1f1f1;
                                    overflow: auto;
                                `}
                            >
                                <pre
                                    css={css`
                                        max-width: 100%;
                                        word-wrap: break-word;
                                    `}
                                    dangerouslySetInnerHTML={{ __html: this.state.error.stack! }}
                                />
                            </AccordionDetails>
                        </Accordion>
                    </div>
                </Center>
            );
        }
        return this.props.children;
    }
}
