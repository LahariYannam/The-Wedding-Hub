import { Icon } from "./icon";
import { InvitationPreview } from "./previews";

const guestSteps = [
  "Open a personal link on any phone.",
  "See only the events your household is invited to.",
  "Choose how many people are coming, or decline.",
  "Reopen the same link to change your reply.",
];

export function GuestExperience() {
  return (
    <section id="guests" aria-label="Guest experience" className="page-section">
      <div className="page-width grid items-center gap-10 md:grid-cols-2 md:gap-12">
        <div className="mx-auto max-w-[30rem]">
          <p className="eyebrow">Guest experience</p>
          <h2 className="section-title mt-4">
            One invitation for <em className="text-berry">the whole family.</em>
          </h2>
          <p className="intro mt-5">
            Give each household a single link to RSVP. Guests can reply without an account or an app.
          </p>
          <ul className="mt-7 space-y-4 text-[0.96rem]">
            {guestSteps.map((step) => (
              <li className="flex items-start gap-3" key={step}>
                <Icon name="check" className="mt-px size-[21px] rounded-full bg-blush p-[2px] text-berry" />
                {step}
              </li>
            ))}
          </ul>
        </div>
        <InvitationPreview />
      </div>
    </section>
  );
}
