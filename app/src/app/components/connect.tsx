import { useEffect } from "react";
import { Center, Loading, Alert, AlertTitle } from "@yacs/ui";
import { useNavigate, useParams } from "react-router";
import { App } from "../../layouts/app";
import { useAcceptCode } from "src/conversation/conversation-hooks";

const renderError = (message: string) => (
  <Center>
    <Alert severity="error">
      <AlertTitle style={{ textAlign: "left" }}>Connect error</AlertTitle>
      {message}
    </Alert>
  </Center>
);

export function Connect() {
  const [accept, , error] = useAcceptCode();
  const history = useNavigate();
  const params = useParams<{ token: string }>();
  useEffect(() => {
    accept(params.token!).then((x) => {
      if (!x) return;
      history(`/${x._id}`);
    });
  }, [params.token]);
  return <App title="Let's connect">{error ? renderError(error) : <Loading />}</App>;
}
