import { useCallback, useEffect, useRef, useState } from "react";

export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null, refreshing: false });
  const seq = useRef(0);
  const run = useCallback((refresh) => {
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: !s.data, refreshing: !!refresh && !!s.data, error: null }));
    return fn()
      .then((data) => id === seq.current && setState({ data, loading: false, error: null, refreshing: false }))
      .catch((error) => id === seq.current && setState({ data: null, loading: false, error, refreshing: false }));
  }, deps);
  useEffect(() => {
    run();
  }, [run]);
  const refresh = useCallback(() => run(true), [run]);
  const setData = useCallback((data) => setState((s) => ({ ...s, data })), []);
  return { ...state, reload: run, refresh, setData };
}

export function useRefreshOnFocus(refresh) {
  const first = useRef(true);
  return useCallback(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    refresh();
  }, [refresh]);
}

