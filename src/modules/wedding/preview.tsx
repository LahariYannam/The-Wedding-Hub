import Image from "next/image";
import lake from "@/app/lake-portrait.png";
import { Lotus } from "@/modules/homepage/brand";
import styles from "./wedding.module.css";

const calendarDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

type PreviewProps = {
  brideName: string;
  groomName: string;
  title?: string | null;
  date: string;
  city?: string | null;
};

export function WeddingPreview({ brideName, groomName, title, date, city }: PreviewProps) {
  const heading = title?.trim();
  const custom = heading && heading !== brideName + " & " + groomName ? heading : undefined;
  const day = date && /^\d{4}-\d\d-\d\d$/.test(date) ? new Date(date + "T00:00:00Z") : null;
  const label = day && Number.isFinite(day.valueOf()) ? calendarDate.format(day) : "Your date";
  const length = custom?.length ?? brideName.length + groomName.length;

  return (
    <aside className={styles.preview} aria-label="Wedding preview">
      <Image src={lake} fill alt="" sizes="(min-width: 900px) 440px, (min-width: 500px) 360px, 90vw" />
      <div className={styles.lettering}>
        <Lotus className="mx-auto w-10 text-berry" />
        <p className="mt-3 text-[0.69rem] font-bold tracking-[0.23em] text-wine uppercase">Save the date</p>
        <p className={styles.names} data-long={length > 27} dir="auto">
          {custom || <>{brideName || "Bride"} <em>&amp;</em> {groomName || "Groom"}</>}
        </p>
        <span className={styles.ornament} aria-hidden="true" />
        <p className="font-semibold">{label}</p>
        <p className="mt-1 text-sm text-wine" dir="auto">{city || "Your location"}</p>
      </div>
    </aside>
  );
}
