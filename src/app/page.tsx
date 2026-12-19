import { getImageProps } from "next/image";
import landscape from "./lake.png";
import portrait from "./lake-portrait.png";

function LakeView() {
  const options = { alt: "", sizes: "100vw", loading: "eager" } as const;
  const { props: wide } = getImageProps({ ...options, src: landscape });
  const { props: tall } = getImageProps({ ...options, src: portrait });

  return (
    <picture className="absolute inset-0 -z-10">
      <source media="(orientation: portrait)" srcSet={tall.srcSet} sizes="100vw" />
      <img {...wide} alt="" className="h-full w-full" />
    </picture>
  );
}

function Lotus() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 72"
      className="mx-auto w-[clamp(4.5rem,8vw,7rem)] text-berry"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="M60 55C44 41 46 25 60 10C74 25 76 41 60 55Z" />
      <path d="M60 55C38 53 29 40 28 21C38 23 45 27 49 34M60 55C82 53 91 40 92 21C82 23 75 27 71 34" />
      <path d="M60 55C42 65 25 58 14 39Q25 37 34 41M60 55C78 65 95 58 106 39Q95 37 86 41" />
      <path d="M43 62Q60 70 77 62" strokeLinecap="round" />
      <g fill="currentColor" stroke="none">
        <circle cx="60" cy="4" r="2" />
        <circle cx="42" cy="16" r="1.8" />
        <circle cx="78" cy="16" r="1.8" />
        <path d="M60 29Q53 40 60 49Q67 40 60 29Z" />
      </g>
    </svg>
  );
}

export default function Home() {
  return (
    <main className="welcome relative isolate grid place-items-center text-center">
      <LakeView />
      <div>
        <Lotus />
        <h1 className="mt-4 font-serif leading-tight tracking-[-0.045em]">
          The Wedding Hub
        </h1>
        <p className="tagline mt-2 font-serif text-balance text-berry italic">
          Plan every celebration, together.
        </p>
        <div aria-hidden="true" className="divider mx-auto">
          <span className="size-1.5 rotate-45 bg-berry" />
        </div>
        <p className="mx-auto max-w-[36ch] leading-relaxed text-balance">
          From Mehendi to the wedding day, bring all your plans into one place.
        </p>
      </div>
    </main>
  );
}
