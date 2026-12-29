"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { sessionChanged } from "@/modules/auth/session-sync";
import { Arrow } from "@/modules/homepage/brand";
import { WeddingPreview } from "./preview";
import { detailsSchema, fieldErrors, weddingSchema } from "./validation";
import styles from "./wedding.module.css";

const initial = {
  brideName: "", groomName: "", weddingDate: "", city: "", timeZone: "Asia/Kolkata",
  title: undefined as string | undefined, description: "",
};

type Field = keyof typeof initial;

export function Onboarding({ userId, zones }: { userId: string; zones: string[] }) {
  const [values, setValues] = useState(initial);
  const [review, setReview] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const { brideName, groomName, weddingDate, city, timeZone, description } = values;
  const suggested = brideName.trim() + " & " + groomName.trim();
  const title = values.title ?? suggested;

  // Wait until React has rendered the field errors or the retry message.
  useEffect(() => {
    if (!message) return;
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    const alert = form.current?.querySelector<HTMLElement>('[role="alert"]');
    (invalid ?? alert)?.focus();
  }, [errors, message]);

  function changeStep(next: boolean) {
    setReview(next);
    setErrors({});
    setMessage("");
    requestAnimationFrame(() => heading.current?.focus());
  }

  function showErrors(fields: Record<string, string>) {
    setErrors(fields);
    setMessage("Please check the highlighted fields.");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const details = { brideName, groomName, weddingDate, location: { city }, timeZone };
    if (!review) {
      const result = detailsSchema.safeParse(details);
      if (!result.success) return showErrors(fieldErrors(result.error));
      return changeStep(true);
    }

    const result = weddingSchema.safeParse({
      ...details, title: title.trim() || undefined, description: description.trim() || undefined,
    });
    if (!result.success) return showErrors(fieldErrors(result.error));

    setMessage("");
    setSaving(true);
    try {
      const response = await fetch("/api/wedding", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Expected-User-Id": userId },
        body: JSON.stringify(result.data),
        signal: AbortSignal.timeout(30_000),
      });
      // Re-read the active account after a save, a lost response or an account switch.
      if (response.status === 201 || response.status === 409) return sessionChanged("/account");
      if (response.status === 401) return sessionChanged("/login");
      setMessage(response.status === 503
        ? "Wedding setup is temporarily unavailable. Please try again in a few minutes."
        : "We couldn’t save your wedding. Please try again.");
    } catch (error) {
      setMessage(error instanceof DOMException && error.name === "TimeoutError"
        ? "We couldn’t confirm the save. Try again to check for your wedding."
        : "Check your connection and try again. Your details are still here.");
    }
    setSaving(false);
  }

  function field(name: Field, label: string, placeholder = "", optional = false) {
    const error = errors[name === "city" ? "location.city" : name];
    const control = {
      id: name, name, required: !optional, disabled: saving,
      value: name === "title" ? title : values[name],
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? name + "-error" : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setValues({ ...values, [name]: event.target.value });
        if (error) {
          setErrors({ ...errors, [name === "city" ? "location.city" : name]: "" });
          setMessage("");
        }
      },
    };
    return (
      <div className={styles.field}>
        <label htmlFor={name}>{label}{optional && <span> (optional)</span>}</label>
        {name === "description" ? (
          <textarea {...control} maxLength={1000} rows={4} placeholder={placeholder} />
        ) : name === "timeZone" ? (
          <select {...control}>
            {zones.map((zone) => <option key={zone} value={zone}>
              {zone === "Asia/Kolkata" ? "India (Asia/Kolkata)" : zone.replaceAll("_", " ")}
            </option>)}
          </select>
        ) : (
          <input {...control} type={name === "weddingDate" ? "date" : "text"}
            placeholder={placeholder} maxLength={name === "title" ? 250 : 120} />
        )}
        {error && <p id={name + "-error"} className="text-sm text-red-800">{error}</p>}
      </div>
    );
  }

  return (
    <form ref={form} method="post" className={styles.columns} onSubmit={submit} noValidate autoComplete="off">
      <div className="min-w-0">
        <div className="flex items-center gap-4">
          <span className="eyebrow shrink-0">Step {review ? "2" : "1"} of 2</span>
          <span aria-hidden="true" className="flex min-w-0 gap-1.5">
            <span className="h-1 w-12 rounded-full bg-berry" />
            <span className={`h-1 w-12 rounded-full ${review ? "bg-berry" : "bg-rule"}`} />
          </span>
        </div>
        <h1 className={styles.heading} ref={heading} tabIndex={-1}>
          {review ? <>Make it <em>yours.</em></> : <>Meet the <em>couple.</em></>}
        </h1>
        <p className="mt-2 text-muted sm:text-lg">
          {review ? "Check the preview and add a personal touch." : "Let’s start with your names, date and location."}
        </p>
        <div className="mt-7 grid gap-5" key={review ? "personalize" : "details"}>
          {review ? (
            <>
              {field("title", "Wedding title", suggested, true)}
              {field("description", "Description", "A few words about your celebration…", true)}
              <p className="wrap-anywhere text-sm leading-6 text-muted">
                <strong className="text-plum">{suggested}</strong><br />
                {city.trim()} · {timeZone.replaceAll("_", " ")}
              </p>
            </>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                {field("brideName", "Bride’s name", "Enter name")}
                {field("groomName", "Groom’s name", "Enter name")}
              </div>
              {field("weddingDate", "Wedding date")}
              {field("city", "Wedding city or location", "e.g. Hyderabad, Telangana")}
              {field("timeZone", "Wedding time zone")}
            </>
          )}
        </div>
      </div>
      <div className={review ? styles.art : styles.desktopArt}>
        <WeddingPreview brideName={brideName.trim()} groomName={groomName.trim()}
          title={values.title} date={weddingDate} city={city.trim()} />
      </div>
      <div className="min-w-0">
        {message && <p role="alert" tabIndex={-1} className="mb-4 rounded-xl bg-red-100 p-4 text-red-800">{message}</p>}
        <div className="flex flex-wrap items-center gap-4">
          {review && (
            <button type="button" disabled={saving} className="inline-flex min-h-12 items-center gap-2 font-semibold text-wine hover:underline"
              onClick={() => changeStep(false)}><Arrow className="rotate-180" /> Back</button>
          )}
          <button className="primary-action min-h-14 flex-1 disabled:cursor-wait disabled:opacity-75"
            type="submit" disabled={saving}>
            {saving ? "Creating…" : review ? "Create wedding" : "Continue"} <Arrow />
          </button>
        </div>
      </div>
    </form>
  );
}
