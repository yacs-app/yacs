import React, { ReactNode } from "react";
interface IAppProps {
    title: string;
    children: ReactNode;
}
export function App(props: IAppProps) {
    return <div>Lorem</div>;
}
