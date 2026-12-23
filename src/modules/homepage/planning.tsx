import Image from "next/image";
import family from "./planning-together.jpg";
import couple from "./couple.jpg";
import { DialogTrigger } from "./dialog-trigger";
import { Icon } from "./icon";
import { sampleEvents } from "./events";

const steps = [
  {
    title: "Create your wedding",
    description: "Add your date and location, then set the schedule for one ceremony or a whole weekend of celebrations.",
  },
  {
    title: "Invite your planning team",
    description: "Bring your partner, family and friends into the plan. Assign tasks so everyone knows what they’re taking care of.",
  },
  {
    title: "Share your invitations",
    description: "Choose the events for each household, send a personal link and follow the replies as they come in.",
  },
];

const features = [
  {
    icon: "calendar",
    title: "Events",
    description: "Keep dates, venues and dress codes together, from the Mehendi to the reception.",
  },
  {
    icon: "task",
    title: "Shared tasks",
    description: "Assign each task to a person, set a due date and see what’s still open.",
  },
  {
    icon: "mail",
    title: "Guests & RSVPs",
    description: "Manage invitations by household and send reminders to guests who haven’t replied.",
  },
  {
    icon: "expense",
    title: "Vendors & expenses",
    description: "Keep vendor contacts, agreed costs and expenses together for each event.",
  },
  {
    icon: "site",
    title: "Wedding website",
    description: "Share your schedule and a YouTube livestream with family joining from afar.",
  },
  {
    icon: "camera",
    title: "Private photo gallery",
    description: "Let guests scan a QR code to share their favourite photos from the celebrations.",
  },
] as const;

export function PlanningSteps() {
  return (
    <section id="how-it-works" className="page-section page-width grid items-center gap-10 md:grid-cols-2 lg:gap-20">
      <div className="md:order-last">
        <p className="eyebrow">How it works</p>
        <h2 className="section-title mt-3">Plan it <em className="text-berry">together.</em></h2>
        <ol className="mt-9 grid gap-7">
          {steps.map(({ title, description }, index) => (
            <li key={title} className="flex items-start gap-4 sm:gap-6">
              <span className="font-serif text-[2rem]/none font-semibold text-berry italic" aria-hidden="true">
                0{index + 1}
              </span>
              <div>
                <h3 className="card-title">{title}</h3>
                <p className="mt-2 max-w-[46ch] text-[0.98rem] leading-relaxed text-pretty text-muted">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <Image
        src={family}
        alt="A couple and a family member planning the wedding over tea"
        sizes="(min-width: 1280px) 550px, (min-width: 768px) 43vw, 90vw"
        className="mx-auto w-full rounded-[45%_45%_1rem_1rem/29%_29%_1rem_1rem] mix-blend-multiply"
      />
    </section>
  );
}

function WebsitePreview() {
  return (
    <dialog
      id="sample-website"
      closedby="any"
      aria-label="Sample wedding website"
      className="surface m-auto max-h-[90dvh] w-[min(90vw,29rem)] max-w-none overflow-auto text-center text-plum shadow-xl backdrop:bg-plum/30"
    >
      <Image src={couple} alt="" sizes="460px" className="h-[176px] w-full object-cover object-[50%_26%]" />
      <div className="p-6 max-[19rem]:p-3">
        <p className="eyebrow">17 October 2027 · Hyderabad</p>
        <h3 tabIndex={-1} className="card-title mt-3 text-4xl outline-none">Ananya &amp; Karthik</h3>
        <p className="mt-2 text-sm text-muted">We can’t wait to celebrate with you!</p>
        <ul className="my-5 divide-y divide-rule border-y border-rule">
          {sampleEvents.map(({ name, time, venue }) => (
            <li key={name} className="flex flex-wrap justify-between gap-2 py-3 text-left text-sm">
              <div>
                <p className="font-semibold">{name}</p>
                <p className="text-muted">{venue}</p>
              </div>
              <span>{time}</span>
            </li>
          ))}
        </ul>
        <form method="dialog">
          <button type="submit" className="secondary-action min-h-11 py-2">Close preview</button>
        </form>
      </div>
    </dialog>
  );
}

export function Features() {
  return (
    <section id="features" className="page-section border-y border-rule bg-linen/70">
      <div className="page-width">
        <div className="text-center">
          <p className="eyebrow">What you can manage</p>
          <h2 className="section-title mt-3">Every detail, <em className="text-berry">in one place.</em></h2>
        </div>
        <ul className="mt-11 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-x-14 lg:gap-y-12">
          {features.map(({ icon, title, description }) => (
            <li key={title} className="flex items-start gap-4 lg:block lg:text-center">
              <Icon name={icon} className="mt-1 size-7 text-berry lg:mx-auto lg:mb-4 lg:size-8" />
              <div>
                <h3 className="card-title">{title}</h3>
                <p className="mx-auto mt-2 max-w-[38ch] text-[0.97rem] leading-relaxed text-pretty text-muted">
                  {description}
                </p>
                {icon === "site" && (
                  <DialogTrigger dialogId="sample-website" className="min-h-11 text-sm font-semibold text-berry underline decoration-berry/40 underline-offset-4 hover:decoration-berry">
                    Preview a wedding website
                  </DialogTrigger>
                )}
              </div>
            </li>
          ))}
        </ul>
        <WebsitePreview />
      </div>
    </section>
  );
}
