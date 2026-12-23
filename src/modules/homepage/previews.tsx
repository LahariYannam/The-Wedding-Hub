"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import invitation from "@/app/lake-portrait.png";
import { Lotus } from "./brand";
import { sampleEvents } from "./events";

// null means no reply. A decline (0 attending) still counts as a reply.
const SampleReply = createContext<{
  attending: number | null;
  setAttending: (count: number) => void;
} | null>(null);

export function SampleWedding({ children }: { children: ReactNode }) {
  const [attending, setAttending] = useState<number | null>(null);
  return (
    <SampleReply value={{ attending, setAttending }}>
      {children}
    </SampleReply>
  );
}

export function useSampleReply() {
  const reply = useContext(SampleReply);
  if (!reply) throw new Error("Wedding previews require a SampleWedding.");
  return reply;
}

export function InvitationPreview() {
  const { attending, setAttending } = useSampleReply();
  const dialog = useRef<HTMLDialogElement>(null);
  const [choice, setChoice] = useState("");
  const capacity = 4;

  return (
    <article
      aria-label="Sample household invitation"
      className="relative isolate mx-auto w-full max-w-[25rem] overflow-hidden rounded-[18px] border-[6px] border-white bg-ivory text-center shadow-[0_18px_56px_#70334724,0_3px_8px_#7033470d]"
    >
      <Image src={invitation} alt="" fill sizes="(max-width: 440px) 90vw, 400px" className="-z-20" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(transparent,#fffaf4ed_24%,#fffaf4ed_72%,transparent)]" />
      <div className="absolute inset-2.5 -z-10 rounded-lg border border-gold/60" />
      <div className="px-5 pt-14 pb-28 sm:px-8 sm:pb-32">
        <Lotus className="mx-auto mb-3 w-10 text-berry" />
        <p className="eyebrow text-[10px]">Sample invitation</p>
        <h3 className="mt-2 font-serif text-[clamp(1.8rem,7vw,2.4rem)] leading-none font-semibold tracking-tight">
          Ananya <em className="text-berry">&amp;</em> Karthik
        </h3>
        <p className="mt-2 text-sm text-muted">17 October 2027 · Hyderabad</p>
        <p className="mt-5 text-sm font-semibold">For the Rao household</p>
        <ul className="mx-auto mt-3 max-w-[17rem] space-y-2 border-y border-gold/30 py-4 text-left text-sm">
          {sampleEvents.map(({ name, time, venue }) => (
            <li key={name}>
              <div className="flex flex-wrap items-center justify-between gap-x-2 font-medium">
                <span>{name}</span>
                <span>{time}</span>
              </div>
              <p className="text-xs text-muted">{venue}</p>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="primary-action mt-5 min-h-11 px-6 text-sm"
          aria-describedby="rsvp-note"
          aria-haspopup="dialog"
          onClick={() => {
            setChoice(attending?.toString() ?? "");
            dialog.current?.showModal();
          }}
        >
          {attending === null ? "RSVP for your household" : "Edit sample RSVP"}
        </button>
        <p id="rsvp-note" role="status" className="mt-3 text-xs font-medium text-muted">
          {attending === null
            ? "No sign-up or password required."
            : attending === 0
              ? "Sample reply · Unable to attend"
              : `Sample reply · ${attending} of ${capacity} attending`}
        </p>
        {attending !== null && (
          <a href="#sample" className="inline-block py-3 text-center text-sm font-medium text-berry underline underline-offset-4">
            See the updated dashboard
          </a>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="rsvp-title"
        aria-describedby="rsvp-description"
        className="surface m-auto w-[min(90vw,24rem)] p-6 text-plum shadow-xl backdrop:bg-plum/25"
      >
        <h3 id="rsvp-title" className="card-title">RSVP for the Rao household</h3>
        <p id="rsvp-description" className="mt-2 text-sm text-muted">
          Try a sample reply. Only the dashboard on this page will change.
        </p>
        <form
          method="dialog"
          className="mt-5"
          onSubmit={() => setAttending(Number(choice))}
        >
          <label className="block font-medium" htmlFor="sample-count">
            How many of you will attend?
          </label>
          <select
            id="sample-count"
            required
            value={choice}
            onChange={(event) => setChoice(event.target.value)}
            className="mt-2 min-h-12 w-full rounded-xl border border-rule bg-ivory px-3"
          >
            <option value="" disabled>Choose a reply</option>
            {Array.from({ length: capacity }, (_, index) => (
              <option key={index} value={index + 1}>
                {index + 1} {index === 0 ? "person" : "people"}
              </option>
            ))}
            <option value="0">We can’t attend</option>
          </select>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="submit" className="primary-action px-4">Try this reply</button>
            <button type="button" className="min-h-11 text-berry" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </article>
  );
}
