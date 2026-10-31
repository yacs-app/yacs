import { useCallback, useState } from "react";
import { errorMessage } from "src/helpers/request";

export function useError() {
  const [error, setState] = useState<string>();
  const setError = useCallback((err: unknown) => setState(err == null ? undefined : errorMessage(err)), []);
  return [error, setError] as const;
}
