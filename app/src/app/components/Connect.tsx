import React, { useEffect, useState } from "react";
import { Center, Loading, Alert, AlertTitle } from "ui";
import { RouteComponentProps, useHistory, useRouteMatch } from "react-router-dom";
import App from "../../layouts/App";
import { AppState } from "../../store";
import { connect } from "react-redux";
import { IAuthState } from "../../auth/types";
import { addConnection } from "../app.service";
import { useAcceptCode } from "src/conversation/conversation.hooks";

const renderError = (message: string) => (
    <Center>
        <Alert severity="error">
            <AlertTitle style={{ textAlign: "left" }}>Connect error</AlertTitle>
            {message}
        </Alert>
    </Center>
);

interface IProps extends RouteComponentProps<{ user: string }> {
    auth: IAuthState;
}

export default function Connect(props: IProps) {
    const [error, setError] = useState("");
    const [accept] = useAcceptCode();
    const history = useHistory();
    const matched = useRouteMatch<{token: string}>();
    useEffect(() => {
        console.log(matched.params.token);
        accept(matched.params.token).then(x => history.push(`/${x._id}`)).catch(x => setError(x.message));
    }, [matched.params.token]);
    return <App title="Let's connect">{error ? renderError(error) : <Loading />}</App>;
}

