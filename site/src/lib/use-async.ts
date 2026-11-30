import { useEffect, useState } from "react";

export function useAsync<T>(run: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ loading: boolean; data?: T; error?: string }>({ loading: true });
  useEffect(() => {
    let cancel = false;
    setState({ loading: true });
    run()
      .then((data) => {
        if (!cancel) setState({ loading: false, data });
      })
      .catch((cause: unknown) => {
        if (!cancel) setState({ loading: false, error: cause instanceof Error ? cause.message : String(cause) });
      });
    return () => {
      cancel = true;
    };
    // The caller passes the dependency list explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
