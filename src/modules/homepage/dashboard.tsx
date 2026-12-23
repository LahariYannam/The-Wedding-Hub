"use client";

import { useState } from "react";
import Image from "next/image";
import { Arrow } from "./brand";
import couple from "./couple.jpg";
import { sampleEvents } from "./events";
import { Icon } from "./icon";
import { useSampleReply } from "./previews";

function UpcomingEvents() {
  const [draft, setDraft] = useState(false);
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between">
        <h3><Icon name="calendar" />Upcoming events</h3>
        <button
          type="button"
          aria-controls="draft-event"
          aria-expanded={draft}
          aria-label={draft ? "Remove draft event" : "Add event to sample wedding"}
          title={draft ? "Remove draft" : "Add event"}
          onClick={() => setDraft(!draft)}
          className="-my-2.5 grid size-[44px] shrink-0 place-items-center rounded-full text-berry hover:bg-blush"
        >
          <Icon name={draft ? "minus" : "plus"} />
        </button>
      </div>
      <ul className="mt-3 grid gap-1">
        <li id="draft-event" hidden={!draft} className="rounded-lg bg-blush p-2 text-sm text-wine">
          Welcome dinner · Draft<br />16 Oct, 7 pm · Courtyard Terrace
        </li>
        {sampleEvents.map((event) => (
          <li key={event.name} className="group flex min-h-9 flex-wrap items-center justify-between gap-x-2 text-sm max-[355px]:flex-col max-[355px]:items-start">
            <span className="flex items-center gap-3 font-medium">
              <span className="size-2 rounded-full bg-[#c05c81] group-last:bg-gold" />
              {event.name}
            </span>
            <span className="text-[13px] text-muted max-[355px]:ml-5">17 Oct · {event.time}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Task({ label, owner }: { label: string; owner: string }) {
  const [complete, setComplete] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={complete}
      className="group grid min-h-11 w-full grid-cols-[auto_1fr_auto] items-center gap-2.5 text-left text-sm max-[19rem]:grid-cols-[auto_1fr] max-[19rem]:py-2"
      onClick={() => setComplete(!complete)}
    >
      <span className="grid size-[18px] shrink-0 place-items-center rounded-[5px] border border-[#cdbbc1] text-white group-hover:border-berry group-aria-pressed:border-berry group-aria-pressed:bg-berry">
        {complete && <Icon name="check" className="size-[16px]" />}
      </span>
      <span className="font-medium group-aria-pressed:text-muted group-aria-pressed:line-through">{label}</span>
      <span className="justify-self-start rounded-full bg-linen px-2.5 py-1 text-xs font-medium text-wine group-last:bg-[#eeedf6] group-last:text-[#655879] max-[19rem]:col-start-2">
        <span className="sr-only">Assigned to </span>{owner}
      </span>
    </button>
  );
}

function ReplyProgress() {
  const { attending } = useSampleReply();
  const replied = attending === null ? 58 : 59;
  const total = 80;
  const percent = (replied / total) * 100;

  return (
    <div>
      <h3><Icon name="guests" />Guest RSVPs</h3>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <div
          aria-hidden="true"
          className="grid size-[76px] place-items-center rounded-full p-[7px]"
          style={{ background: `conic-gradient(var(--color-berry) ${percent}%, #f6e8eb 0)` }}
        >
          <span className="grid size-full place-items-center rounded-full bg-white font-semibold text-berry">
            {Math.round(percent)}%
          </span>
        </div>
        <div className="text-sm">
          <p className="font-semibold">{replied} of {total} replied</p>
          <p className="mt-1 text-muted">{total - replied} awaiting a reply</p>
          <a href="#guests" className="mt-1.5 inline-flex items-center gap-1.5 font-medium text-berry hover:underline">
            Try a guest RSVP <Arrow className="size-4" />
          </a>
        </div>
      </div>
    </div>
  );
}

export function DashboardPreview() {
  return (
    <article id="sample" aria-label="Sample wedding dashboard" className="dashboard page-width px-5 max-[19rem]:px-4 sm:px-8 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-rule py-5">
        <div className="flex items-center gap-3.5 max-[19rem]:flex-col max-[19rem]:items-start">
          <Image src={couple} alt="" sizes="48px" className="size-12 shrink-0 rounded-full object-cover object-[50%_30%]" />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h2 className="card-title max-[375px]:text-[23px]">Ananya &amp; Karthik</h2>
            <span className="rounded-full bg-blush px-3 py-1 text-xs font-medium text-berry">Sample dashboard</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted sm:text-sm">
          <span className="flex items-center gap-2"><Icon name="calendar" className="size-4 text-berry" />17 October 2027</span>
          <span className="flex items-center gap-1.5"><Icon name="pin" className="size-4 text-berry" />Hyderabad</span>
        </div>
      </div>
      <div className="grid grid-cols-1 divide-rule max-lg:divide-y lg:grid-cols-[1.1fr_1fr_.94fr] lg:divide-x lg:py-7">
        <div className="py-5 lg:py-0 lg:pr-6 xl:pr-9"><UpcomingEvents /></div>
        <div className="py-5 lg:px-6 lg:py-0 xl:px-9">
          <h3><Icon name="task" />Team tasks</h3>
          <div className="mt-2">
            <Task label="Confirm photographer" owner="Meera" />
            <Task label="Choose the flowers" owner="Arjun" />
          </div>
        </div>
        <div className="py-5 lg:py-0 lg:pl-6 xl:pl-9"><ReplyProgress /></div>
      </div>
    </article>
  );
}
