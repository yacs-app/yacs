import React, { useEffect, useState } from "react";
import Loading, { Center } from "../../../components/ui/Loading";
import { RouteComponentProps } from "react-router-dom";
import Axios from "axios";
import App from "../../layouts/App";
import Alert from "@material-ui/lab/Alert";
import AlertTitle from "@material-ui/lab/AlertTitle";
import { AppState } from "../../store";
import { connect } from "react-redux";
import { IAuthState } from "../../auth/types";
import { addConnection } from "../app.service";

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

function Connect(props: IProps) {
    const [error, setError] = useState("");
    useEffect(() => {
        if (!props.auth.isLoggedIn) {
            return;
        }
        addConnection(props.match.params.user)
            .then((data) => {
                props.history.replace(`/${data._id}`);
            })
            .catch((err) => {
                setError(err.response?.data ?? err.message);
            });
    }, [props.auth.isLoggedIn]);
    return <App title="Let's connect">{error ? renderError(error) : <Loading />}</App>;
}

export default connect((state: AppState) => ({ auth: state.auth }))(Connect);
