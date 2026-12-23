"use client";

import { Arrow, Lotus } from "./brand";

export function AccountNotice() {
  return (
    <dialog
      id="account-notice"
      closedby="any"
      aria-labelledby="notice-title"
      aria-describedby="notice-description"
      className="surface m-auto max-h-[90dvh] w-[min(90vw,25rem)] max-w-none overflow-auto p-7 text-center text-plum shadow-xl backdrop:bg-plum/30 max-[19rem]:p-3"
    >
      <Lotus className="mx-auto mb-4 w-11 text-berry" />
      <h2 id="notice-title" tabIndex={-1} className="card-title outline-none">Accounts are coming soon</h2>
      <p id="notice-description" className="mt-3 text-pretty text-muted">
        Sign-up and sign-in aren’t available yet. You can explore the sample wedding now. Changes reset when you reload.
      </p>
      <form method="dialog" className="mt-6 flex flex-wrap items-center justify-center gap-5">
        <a
          href="#sample"
          className="primary-action min-h-11 px-5 text-sm max-[19rem]:px-3"
          onClick={(event) => event.currentTarget.closest("dialog")?.close()}
        >
          Try the sample <Arrow className="max-[19rem]:hidden" />
        </a>
        <button type="submit" className="min-h-11 font-medium text-berry hover:underline">
          Close
        </button>
      </form>
    </dialog>
  );
}
