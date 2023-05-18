import { css } from "@emotion/react";
import React, { Component, ReactNode } from "react";
interface IState {
    hasError: boolean;
    message?: string;
}
interface IProps {
    children: ReactNode;
}
export class ErrorBoundary extends Component<IProps, IState> {
    state: IState = { hasError: false };

    static getDerivedStateFromError(error: Error) {
        // Update state so the next render will show the fallback UI.
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: any) {
        if (process.env.NODE_ENV !== "production") {
            throw error;
        }
        // You can also log the error to an error reporting service
        this.setState({ message: error.message });
    }

    render() {
        if (this.state.hasError) {
            return (
                <div>
                    <h1>Something went wrong.</h1>
                    <div
                        css={css`
                            color: red;
                        `}
                    >
                        {this.state.message}
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}
