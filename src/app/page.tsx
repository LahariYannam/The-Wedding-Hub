import Image from "next/image";
import lakeside from "@/modules/homepage/lakeside-wedding.png";
import { Arrow, Brand, StartPlanning } from "@/modules/homepage/brand";
import { SampleWedding } from "@/modules/homepage/previews";
import { DashboardPreview } from "@/modules/homepage/dashboard";
import { DialogTrigger } from "@/modules/homepage/dialog-trigger";
import { MobileMenu } from "@/modules/homepage/mobile-menu";
import { PlanningSteps, Features } from "@/modules/homepage/planning";
import { GuestExperience } from "@/modules/homepage/guest-experience";
import { QuestionsAndStart } from "@/modules/homepage/questions";

function SectionLinks() {
  return (
    <>
      <a href="#how-it-works">How it works</a>
      <a href="#features">Features</a>
      <a href="#guests">Guest experience</a>
      <a href="#faqs">FAQs</a>
    </>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-rule/80 bg-ivory/95 backdrop-blur-md">
      <div className="page-width flex h-17 items-center justify-between gap-2 lg:h-20">
        <Brand />
        <nav aria-label="Primary" className="nav-links hidden lg:flex">
          <SectionLinks />
        </nav>
        <div className="flex shrink-0 items-center gap-1 lg:gap-7">
          <DialogTrigger dialogId="account-notice" className="min-h-11 whitespace-nowrap px-1 text-sm font-medium hover:text-berry lg:text-[15px]">
            Sign in
          </DialogTrigger>
          <StartPlanning compact />
          <MobileMenu>
            <nav aria-label="Mobile" className="nav-links flex flex-col">
              <SectionLinks />
            </nav>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section aria-labelledby="headline" className="hero">
      <div className="page-width hero-copy">
        <h1 id="headline">
          One wedding.{" "}
          <em className="block text-berry">One shared plan.</em>
        </h1>
        <p className="intro">
          Plan your events, share tasks with family and friends, and track guest replies in one place.
        </p>
        <div className="hero-actions">
          <StartPlanning />
          <a href="#sample" className="secondary-action">
            View sample plan <Arrow className="rotate-90" />
          </a>
        </div>
      </div>
      <div className="hero-art">
        <Image
          src={lakeside}
          alt="An illustrated couple looking out over a palace on the lake in Udaipur"
          className="size-full object-cover"
          preload
          sizes="(min-width: 1728px) 1152px, (min-width: 768px) 67vw, 115vw"
        />
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div id="top">
      <a href="#main" className="sr-only z-50 rounded-lg bg-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:p-3">
        Skip to main content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <SampleWedding>
          <Hero />
          <DashboardPreview />
          <PlanningSteps />
          <Features />
          <GuestExperience />
        </SampleWedding>
        <QuestionsAndStart />
      </main>
      <footer className="border-t border-rule">
        <div className="page-width flex flex-wrap items-center justify-between gap-6 py-8 max-lg:flex-col">
          <Brand />
          <nav aria-label="Footer" className="nav-links grid grid-cols-2 justify-items-center sm:flex">
            <SectionLinks />
          </nav>
          <a href="#top" className="inline-flex items-center gap-2 py-3 text-sm font-medium text-berry">
            Back to top <Arrow className="-rotate-90" />
          </a>
        </div>
      </footer>
    </div>
  );
}
