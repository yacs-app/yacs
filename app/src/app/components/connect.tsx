import { useEffect, useRef } from "react";
import { Center, Loading, Alert, AlertTitle } from "src/components/ui";
import { useNavigate, useParams } from "react-router";
import { App } from "../../layouts/app";
import { useAcceptCode } from "src/conversation/hooks";
import type { TokenParams } from "src/route-params";
import { errorMessage } from "src/helpers/request";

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
  const accept = useAcceptCode();
  const navigate = useNavigate();
  const params = useParams<TokenParams>();
  const accepted = useRef<string>(undefined);
  useEffect(() => {
    if (accepted.current === params.token) {
      return;
    }
    accepted.current = params.token;
    accept.mutate(params.token!, {
      onSuccess: (x) => navigate(`/${x._id}`, { replace: true }),
    });
  }, [params.token]);
  return <App title="Let's connect">{accept.error ? renderError(errorMessage(accept.error)) : <Loading />}</App>;
}
