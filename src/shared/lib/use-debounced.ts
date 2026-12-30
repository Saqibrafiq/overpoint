import { useCallback, useEffect, useRef, useState } from 'react';

const delayMs = 200;

/** Calls the function once its argument has stopped changing for a moment. */
export function useDebouncedCallback<T>(callback: (value: T) => void) {
  const latest = useRef(callback);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    latest.current = callback;
  });
  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );

  return useCallback((value: T) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      latest.current(value);
    }, delayMs);
  }, []);
}

/** The value once it has stopped changing for a moment. */
export function useDebounced<T>(value: T) {
  const [debounced, setDebounced] = useState(value);
  const update = useDebouncedCallback(setDebounced);
  useEffect(() => {
    update(value);
  }, [value, update]);
  return debounced;
}
