"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { notifySessionChange, sessionChanged } from "@/modules/auth/session-sync";
import { WeddingPreview } from "./preview";
import { WeddingFields, type WeddingDraft } from "./wedding-fields";
import { fieldErrors, weddingPatchSchema, type WeddingPatch } from "./validation";
import styles from "./wedding.module.css";

type EditorProps = {
  userId: string;
  version: string;
  zones: string[];
  details: WeddingDraft;
};

function suggestedTitle(draft: WeddingDraft) {
  return draft.brideName.trim() + " & " + draft.groomName.trim();
}

function changes(original: WeddingDraft, draft: WeddingDraft): WeddingPatch {
  const patch: WeddingPatch = {};
  for (const field of ["brideName", "groomName", "timeZone", "weddingDate", "description"] as const) {
    if (draft[field].trim() !== original[field]) patch[field] = draft[field].trim();
  }
  if (draft.city.trim() !== original.city) patch.location = { city: draft.city.trim() };
  const title = draft.title?.trim() ?? suggestedTitle(draft);
  if (title !== original.title) patch.title = title;
  return patch;
}

export function EditWedding(props: EditorProps) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function close(updated: boolean) {
    setEditing(false);
    setSaved(updated);
    if (updated) {
      notifySessionChange();
      startTransition(() => router.refresh());
    }
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }

  return (
    <div>
      <button type="button" ref={trigger} aria-haspopup="dialog" className="primary-action max-w-full"
        aria-disabled={refreshing} onClick={() => {
          if (refreshing) return;
          setSaved(false);
          setEditing(true);
        }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <path d="m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5Zm10-10 4 4" />
        </svg>
        Edit wedding details
      </button>
      <p role="status" className="text-sm font-semibold text-wine">
        {saved && <span className="mt-3 block">Wedding details saved.</span>}
      </p>
      {editing && <Editor {...props} onClose={close} />}
    </div>
  );
}

function Editor({ userId, version, details, zones, onClose }: EditorProps & { onClose: (saved: boolean) => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  // A refresh from another tab must not replace this draft or advance its version.
  const [original] = useState({ details, version });
  const [draft, setDraft] = useState<WeddingDraft>(() => ({
    ...details, title: details.title === suggestedTitle(details) ? undefined : details.title,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const stale = conflict || original.version !== version;
  const patch = changes(original.details, draft);
  const dirty = Object.keys(patch).length > 0;

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    node.querySelector("h2")?.focus();
    return () => node.close();
  }, []);

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!message) return;
    const invalid = dialog.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (invalid ?? dialog.current?.querySelector<HTMLElement>('[role="alert"]'))?.focus();
  }, [message, errors]);

  function cancel() {
    if (saving || (dirty && !window.confirm("Discard your unsaved wedding changes?"))) return;
    onClose(false);
    if (stale) router.refresh();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty || saving || stale) return;
    const result = weddingPatchSchema.safeParse(patch);
    if (!result.success) {
      setErrors(fieldErrors(result.error));
      setMessage("Please check the highlighted fields.");
      return;
    }
    setMessage("");
    setSaving(true);
    try {
      const response = await fetch("/api/wedding", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json", "X-Expected-User-Id": userId,
          "X-Wedding-Version": original.version,
        },
        body: JSON.stringify(result.data),
        signal: AbortSignal.timeout(30_000),
      });
      if (response.ok) return onClose(true);
      if (response.status === 401) {
        leaving.current = true;
        return sessionChanged("/login");
      }
      if (response.status === 409) {
        const { error } = await response.json();
        if (error.code === "ACCOUNT_CHANGED") {
          leaving.current = true;
          return sessionChanged("/account");
        }
        setConflict(true);
        router.refresh();
      } else if (response.status === 403 || response.status === 404) {
        setMessage("You no longer have access to edit this wedding.");
      } else {
        setMessage("We couldn’t save your changes. Please try again.");
      }
    } catch {
      setMessage("We couldn’t confirm the save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog className={styles.editor} ref={dialog} aria-labelledby="edit-heading"
      onCancel={(event) => { event.preventDefault(); cancel(); }}>
      <form method="post" onSubmit={save} noValidate autoComplete="off"
        className="flex max-h-[94dvh] flex-col max-sm:max-h-dvh">
        <div className={styles.editBody}>
          <div className="min-w-0">
            <h2 id="edit-heading" tabIndex={-1}
              className="font-serif text-[clamp(2.15rem,4vw,3rem)] leading-none font-bold tracking-tight focus:outline-none">
              Edit wedding <em className="font-semibold text-berry">details</em>
            </h2>
            <p className="mt-2 text-muted">Your preview updates as you type.</p>
            <div className="mt-6 grid gap-4">
              <WeddingFields section="all" values={draft} zones={zones} saving={saving} errors={errors}
                onChange={(next, key) => {
                  setDraft(next);
                  if (errors[key]) setErrors({ ...errors, [key]: "" });
                  setMessage("");
                }} />
            </div>
          </div>
          <WeddingPreview brideName={draft.brideName.trim()} groomName={draft.groomName.trim()}
            date={draft.weddingDate} city={draft.city.trim()} title={draft.title} />
        </div>
        <div className="border-t border-rule bg-ivory px-5 py-4 sm:px-10">
          {(stale || message) && (
            <p role="alert" tabIndex={-1} className="mb-3 text-sm font-medium text-red-800">
              {stale ? "This wedding was updated elsewhere. Close this draft and reopen the editor to see the latest details." : message}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2">
            <button type="button" disabled={saving} onClick={cancel}
              className="min-h-11 font-semibold text-wine hover:underline">Cancel</button>
            <button type="submit" disabled={!dirty || saving || stale}
              className="primary-action max-w-full disabled:opacity-60">
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
