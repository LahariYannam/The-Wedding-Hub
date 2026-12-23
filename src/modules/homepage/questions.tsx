import Image from "next/image";
import lake from "@/app/lake.png";
import { StartPlanning } from "./brand";
import { Icon } from "./icon";
import { AccountNotice } from "./account-notice";

const questions = [
  {
    question: "Can we plan a wedding over several days?",
    answer: "Yes. Give each event its own date, time and venue. You can plan a single ceremony, a full weekend or celebrations in different cities.",
  },
  {
    question: "Can we both plan with family and friends?",
    answer: "Yes. Invite your partner, relatives and friends to the same wedding. Team members can update events, take on tasks and follow guest replies. Admins manage who joins the team.",
  },
  {
    question: "Can we invite different guests to different events?",
    answer: "Yes. Choose the events for each household. For example, you can invite everyone to the reception and keep the Mehendi small.",
  },
  {
    question: "Do guests need an account to RSVP?",
    answer: "No. Guests open their invitation link and reply for their household. They can change their answer using the same link.",
  },
  {
    question: "Is the wedding website the same as an invitation?",
    answer: "Your website shares the details you publish for everyone. Each household gets its own invitation link with its events and RSVP options.",
  },
];

export function QuestionsAndStart() {
  return (
    <>
      <section id="faqs" className="page-section page-width grid items-start gap-8 border-t border-rule md:grid-cols-[2fr_3fr] md:gap-16">
        <div>
          <p className="eyebrow">FAQs</p>
          <h2 className="section-title mt-4">
            Frequently asked <em className="text-berry">questions.</em>
          </h2>
        </div>
        <div className="divide-y divide-rule border-b border-rule">
          {questions.map(({ question, answer }, index) => (
            <details key={question} open={index === 0} className="group">
              <summary className="flex min-h-16 items-center justify-between gap-5 py-5 text-[1.075rem] font-medium hover:text-berry group-first:pt-0">
                {question}
                <Icon name="plus" className="size-5 text-berry group-open:hidden" />
                <Icon name="minus" className="hidden size-5 text-berry group-open:block" />
              </summary>
              <p className="max-w-prose pr-6 pb-6 leading-relaxed text-pretty text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section id="start" className="relative isolate overflow-hidden px-6 pt-12 pb-36 text-center sm:pt-20 sm:pb-48">
        <Image src={lake} alt="" fill sizes="100vw" className="-z-20 object-cover object-[center_94%]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,#fffaf4,#fffaf4dc_38%,#fffaf476_66%,transparent)]" />
        <h2 className="section-title">Ready to plan <em className="text-berry">together?</em></h2>
        <div className="mt-7"><StartPlanning /></div>
      </section>
      <AccountNotice />
    </>
  );
}
