"use client";

import type { ReactNode } from "react";

export function DialogTrigger({
  dialogId,
  className,
  children,
}: {
  dialogId: "recovery-notice" | "sample-website";
  className: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-controls={dialogId}
      className={className}
      onClick={(event) => {
        const dialog = document.getElementById(dialogId);
        if (dialog instanceof HTMLDialogElement) {
          // Give the browser a focus target to restore even after a pointer click.
          event.currentTarget.focus({ preventScroll: true });
          dialog.showModal();
        }
      }}
    >
      {children}
    </button>
  );
}
