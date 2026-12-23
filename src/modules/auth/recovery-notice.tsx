"use client";

import { Lotus } from "@/modules/homepage/brand";

export function RecoveryNotice() {
  return (
    <dialog
      id="recovery-notice"
      closedby="any"
      aria-labelledby="notice-title"
      aria-describedby="notice-description"
      className="surface m-auto max-h-[90dvh] w-[min(90vw,25rem)] max-w-none overflow-auto p-7 text-center text-plum shadow-xl backdrop:bg-plum/30 max-[19rem]:p-3"
    >
      <Lotus className="mx-auto mb-4 w-11 text-berry" />
      <h2 id="notice-title" tabIndex={-1} className="card-title outline-none">Password recovery is coming soon</h2>
      <p id="notice-description" className="mt-3 text-pretty text-muted">
        We can’t send reset links yet. If you saved your password in your browser, check your password manager.
      </p>
      <form method="dialog" className="mt-6 flex flex-wrap items-center justify-center gap-5">
        <button type="submit" className="primary-action">
          Back to sign in
        </button>
      </form>
    </dialog>
  );
}
