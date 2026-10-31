import { type ReactElement, useEffect, useState } from "react";
import { Center, Loading, Button, Alert } from "src/components/ui";

interface IProps {
  children: ReactElement;
}

export function Initialize(props: IProps) {
  const [loading] = useState(false);
  const [error, setError] = useState<string>();
  async function init() {
    setError(undefined);
    // setLoading(false);
  }
  useEffect(() => {
    init().catch((err: Error) => {
      setError(err.message);
      // setLoading(false);
    });
  }, []);

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <SomethingWrong error={error} />;
  }
  return props.children;
}

interface IWrongProps {
  error: string;
}
function SomethingWrong(props: IWrongProps) {
  return (
    <Center>
      <Alert severity="error">
        {props.error}
        <Button color="inherit" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </Alert>
    </Center>
  );
}
