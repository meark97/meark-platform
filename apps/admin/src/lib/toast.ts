export type ToastKind = "success" | "error" | "info" | "warn";

export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

type Listener = (items: ToastItem[]) => void;

let sequence = 0;
let items: ToastItem[] = [];
const timers = new Map<number, number>();
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) listener(items);
}

export function dismissToast(id: number): void {
  const timer = timers.get(id);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    timers.delete(id);
  }
  items = items.filter((item) => item.id !== id);
  emit();
}

export function showToast(message: string, kind: ToastKind = "success"): number {
  const id = ++sequence;
  items = [...items, { id, message, kind }];
  emit();

  timers.set(
    id,
    window.setTimeout(() => {
      timers.delete(id);
      items = items.filter((item) => item.id !== id);
      emit();
    }, 4000),
  );

  return id;
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener(items);
  return () => {
    listeners.delete(listener);
  };
}
