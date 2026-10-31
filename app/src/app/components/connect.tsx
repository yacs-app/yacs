import { useEffect, useRef } from "react";
import { Center, Loading, Alert, AlertTitle } from "src/components/ui";
import { useNavigate, useParams } from "react-router";
import { App } from "../../layouts/app";
import { useAcceptCode } from "src/conversation/conversation-hooks";
import type { TokenParams } from "src/route-params";

function renderError(message: string) {
  return (
    <Center>
      <Alert severity="error">
        <AlertTitle style={{ textAlign: "left" }}>Connect error</AlertTitle>
        {message}
      </Alert>
    </Center>
  );
}

export function Connect() {
  const [accept, , error] = useAcceptCode();
  const history = useNavigate();
  const params = useParams<TokenParams>();
  const accepted = useRef<string>(undefined);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (accepted.current === params.token) {
      return;
    }
    accepted.current = params.token;
    accept(params.token!).then((x) => {
      if (!x || !mounted.current) return;
      history(`/${x._id}`, { replace: true });
    });
  }, [params.token]);
  return <App title="Let's connect">{error ? renderError(error) : <Loading />}</App>;
}
