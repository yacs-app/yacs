import { useEffect, useState } from "react";
import { Center, Loading, Alert, AlertTitle } from "ui";
import { useNavigate, useParams } from "react-router";
import App from "../../layouts/App";
import { type IAuthState } from "../../auth/types";
import { useAcceptCode } from "src/conversation/conversation.hooks";

const renderError = (message: string) => (
    <Center>
        <Alert severity="error">
            <AlertTitle style={{ textAlign: "left" }}>Connect error</AlertTitle>
            {message}
        </Alert>
    </Center>
);

interface IProps {
    auth: IAuthState;
}

export default function Connect(props: IProps) {
    const [error, setError] = useState("");
    const [accept] = useAcceptCode();
    const history = useNavigate();
    const params = useParams<{ token: string }>();
    useEffect(() => {
        console.log(params.token);
        accept(params.token!)
            .then((x) => history(`/${x._id}`))
            .catch((x) => setError(x.message));
    }, [params.token]);
    return <App title="Let's connect">{error ? renderError(error) : <Loading />}</App>;
}
