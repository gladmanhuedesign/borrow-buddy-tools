import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { BackendUnavailableError } from "./lovable-api";

// What each screen last loaded, kept while the app is open so a screen shows at once when reopened.
const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function readCached<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined;
}

export function writeCached<T>(key: string, update: (current: T | undefined) => T | undefined): void {
  const next = update(cache.get(key) as T | undefined);
  if (next === undefined) cache.delete(key);
  else cache.set(key, next);
  notify();
}

/** Forgets everything loaded, when the person signs out. */
export function clearCached(): void {
  cache.clear();
  notify();
}

export type Problem = "failed" | "unavailable" | null;

/** Loads one thing for a screen, again whenever the screen comes back into view. */
export function useApi<T>(key: string, load: () => Promise<T>) {
  const data = useSyncExternalStore(
    subscribe,
    () => cache.get(key) as T | undefined,
    () => undefined,
  );
  const [problem, setProblem] = useState<Problem>(null);
  const [loading, setLoading] = useState(data === undefined);
  const loader = useRef(load);
  loader.current = load;
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const next = await loader.current();
      cache.set(key, next);
      notify();
      if (alive.current) setProblem(null);
    } catch (error) {
      if (alive.current) setProblem(error instanceof BackendUnavailableError ? "unavailable" : "failed");
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [key]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { data, loading: loading && data === undefined, problem: data === undefined ? problem : null, reload };
}
