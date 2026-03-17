import { useState, useCallback, useRef } from 'react';

let toastFn: ((msg: string) => void) | null = null;

export function useToastRef(fn: (msg: string) => void) {
  toastFn = fn;
}

export function toast(msg: string) {
  toastFn?.(msg);
}

export function ToastProvider() {
  const [msg, setMsg] = useState('');
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const show = useCallback((m: string) => {
    setMsg(m);
    setOn(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), 2600);
  }, []);

  useToastRef(show);

  return (
    <div className={`toast ${on ? 'on' : ''}`}>{msg}</div>
  );
}
