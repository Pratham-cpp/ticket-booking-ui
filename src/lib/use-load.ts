import { useEffect, useState } from "react";

type Load<T> = (signal: AbortSignal) => Promise<T>;
type Result<T> = { load: Load<T>; attempt: number; data?: T; error?: string };

/**
 * Runs `load` when the component appears and whenever `load` changes, so wrap it in useCallback.
 * `slow` becomes true after 4 seconds: the free server sleeps, and waking it takes a while.
 */
export function useLoad<T>(load: Load<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T>>();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => setSlow(true), 4000);
    load(controller.signal)
      .then((data) => setResult({ load, attempt, data }))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setResult({ load, attempt, error: error.message });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
      setSlow(false);
    };
  }, [load, attempt]);

  // A result from an earlier request, such as the previous page, is out of date.
  const current = result?.load === load && result.attempt === attempt ? result : undefined;
  return { data: current?.data, error: current?.error, slow, retry: () => setAttempt(attempt + 1) };
}
