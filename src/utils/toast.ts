/**
 * Lightweight toast notification system using event emitter pattern.
 * Works from both React components and plain functions/hooks.
 */

/** One button a toast can carry (e.g. Undo). Activating it runs `onClick` once and dismisses the toast. */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface Toast {
  id: string;
  message: string;
  type: 'error' | 'warning' | 'success' | 'info';
  action?: ToastAction;
}

export interface ToastOptions {
  /** Auto-dismiss delay; 0 keeps the toast until closed. Default 4000. */
  durationMs?: number;
  action?: ToastAction;
}

const DEFAULT_DURATION_MS = 4000;

type Listener = (toasts: Toast[]) => void;

let toasts: Toast[] = [];
let listeners: Listener[] = [];

function notify() {
  for (const listener of listeners) {
    listener(toasts);
  }
}

/**
 * Shows a toast. The third argument is the auto-dismiss delay in ms, or an
 * options object that can also carry one action button.
 */
export function addToast(
  message: string,
  type: Toast['type'] = 'info',
  options: number | ToastOptions = DEFAULT_DURATION_MS,
): string {
  const { durationMs = DEFAULT_DURATION_MS, action } =
    typeof options === 'number' ? { durationMs: options } : options;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  toasts = [...toasts, { id, message, type, ...(action ? { action } : {}) }];
  notify();

  if (durationMs > 0) {
    setTimeout(() => removeToast(id), durationMs);
  }

  return id;
}

export function removeToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  notify();
}

export function subscribeToast(listener: Listener): () => void {
  listeners.push(listener);
  listener(toasts);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}
