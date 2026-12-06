import { useId, useRef } from "react";

export function DialogDemo() {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <div className="ui-demo-stack">
        <p className="ui-demo-note">
          原生 dialog 的打开、Esc、焦点陷阱与返回焦点都由浏览器负责。
        </p>
        <div className="ui-demo-row">
          <button
            type="button"
            className="ui-button ui-button--primary"
            onClick={() => ref.current?.showModal()}
          >
            打开对话框
          </button>
        </div>
      </div>

      <dialog
        ref={ref}
        className="ui-dialog"
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) ref.current?.close();
        }}
      >
        <div className="ui-dialog__body">
          <h2 id={titleId}>删除这个预设？</h2>
          <p>删除后无法恢复。当前正在使用的预设会回到默认色板。</p>
          <div className="ui-dialog__actions">
            <button type="button" className="ui-button" onClick={() => ref.current?.close()}>
              保留
            </button>
            <button type="button" className="ui-button ui-button--primary" onClick={() => ref.current?.close()}>
              删除
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
