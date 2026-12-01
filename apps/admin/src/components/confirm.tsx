import { useEffect, useRef, useState } from "react";
import { Button } from "./ui";

export interface ConfirmRequest {
  title: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
}

interface Pending {
  request: ConfirmRequest;
  resolve: (ok: boolean) => void;
}

type Watcher = (pending: Pending | null) => void;

let pending: Pending | null = null;
const watchers = new Set<Watcher>();

function publish(): void {
  for (const watcher of watchers) watcher(pending);
}

/** 替代 window.confirm：可读、可聚焦、可 Esc，样式跟控制台一致 */
export function confirmAction(request: ConfirmRequest): Promise<boolean> {
  return new Promise((resolve) => {
    pending = { request, resolve };
    publish();
  });
}

export function ConfirmHost() {
  const [state, setState] = useState<Pending | null>(pending);
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const watcher: Watcher = (next) => setState(next);
    watchers.add(watcher);
    return () => {
      watchers.delete(watcher);
    };
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (state && dialog && !dialog.open) {
      dialog.showModal();
      if (state.request.tone === "danger") cancelRef.current?.focus();
    }
  }, [state]);

  const settle = (ok: boolean): void => {
    const current = pending;
    pending = null;
    publish();
    ref.current?.close();
    current?.resolve(ok);
  };

  const request = state?.request;

  return (
    <dialog
      ref={ref}
      className="ad-dialog"
      onCancel={(event) => {
        event.preventDefault();
        settle(false);
      }}
      onClose={() => {
        if (pending) settle(false);
      }}
    >
      {request ? (
        <>
          <h2 className="ad-dialog__head">{request.title}</h2>
          {request.body ? <p className="ad-dialog__body">{request.body}</p> : <div className="h-2" />}
          <div className="ad-dialog__foot">
            <Button ref={cancelRef} onClick={() => settle(false)}>
              {request.cancelLabel ?? "取消"}
            </Button>
            <Button
              variant={request.tone === "danger" ? "danger-solid" : "primary"}
              onClick={() => settle(true)}
              autoFocus={request.tone !== "danger"}
            >
              {request.confirmLabel ?? "确定"}
            </Button>
          </div>
        </>
      ) : null}
    </dialog>
  );
}
