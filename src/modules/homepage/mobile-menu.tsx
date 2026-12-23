"use client";

import { useRef, type ReactNode } from "react";

export function MobileMenu({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDivElement>(null);

  return (
    <div
      className="lg:hidden"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          menu.current?.hidePopover();
        }
      }}
    >
      <button
        type="button"
        aria-label="Navigation menu"
        popoverTarget="mobile-menu"
        className="grid size-11 place-items-center rounded-full text-plum hover:bg-linen"
      >
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24">
          <path d="M3 6h18M3 12h18M3 18h18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      </button>
      <div
        ref={menu}
        id="mobile-menu"
        popover="auto"
        className="fixed inset-x-0 top-17 bottom-auto m-0 max-h-[calc(100dvh-4.25rem)] w-full overflow-y-auto border-y border-rule bg-ivory text-plum shadow-md lg:hidden"
        onClick={(event) => {
          if (event.target instanceof HTMLAnchorElement) {
            event.currentTarget.hidePopover();
          }
        }}
      >
        <div className="page-width flex flex-col py-2">{children}</div>
      </div>
    </div>
  );
}
