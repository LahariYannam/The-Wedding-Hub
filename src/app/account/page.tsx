import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/modules/auth/current-user";
import { SignOut } from "@/modules/auth/sign-out";
import { Arrow, Brand } from "@/modules/homepage/brand";
import { EditWedding } from "@/modules/wedding/edit-wedding";
import { Onboarding } from "@/modules/wedding/onboarding";
import { WeddingPreview } from "@/modules/wedding/preview";
import { weddingFor } from "@/modules/wedding/service";
import styles from "@/modules/wedding/wedding.module.css";

export const metadata = {
  title: "Your wedding | The Wedding Hub",
  robots: { index: false },
};

// Render the same time zone list on the server and in every browser.
const zones = ["Asia/Kolkata", "UTC", ...Intl.supportedValuesOf("timeZone")
  .filter((zone) => zone !== "Asia/Calcutta" && zone !== "Asia/Kolkata" && zone !== "UTC")];

export default async function AccountPage() {
  const user = await currentUser();
  if (user === null) redirect("/login");

  const current = user ? await weddingFor(user.id).catch(() => undefined) : undefined;
  const wedding = current?.wedding;
  return (
    <>
      <header className="border-b border-rule">
        <div className="page-width flex min-h-19 flex-wrap items-center justify-between gap-2 py-3 lg:min-h-22">
          <Brand href="/" />
          <div className="flex items-center gap-6">
            {user && <span className="hidden max-w-64 truncate text-sm text-muted sm:block">{user.name}</span>}
            <SignOut />
          </div>
        </div>
      </header>
      <main className={styles.main}>
        {!user || current === undefined ? (
          <div role="alert" className="space-y-6 text-center">
            <h1 className="section-title">We couldn’t load your wedding details</h1>
            <a href="/account" className="primary-action">Try again</a>
          </div>
        ) : wedding && current ? (
          <div className={styles.columns}>
            <div className="min-w-0 space-y-5 wrap-anywhere">
              <p className="eyebrow">Your wedding · {current.role === "ADMIN" ? "Admin" : "Manager"}</p>
              <h1 className={styles.heading}>Your wedding space is <em>ready.</em></h1>
              <p className="text-lg text-muted">Your details are saved. Sign in any time to see them here.</p>
              <dl className="grid gap-4 border-y border-rule py-6">
                <div><dt className="text-sm text-muted">Couple</dt>
                  <dd className="font-semibold">{wedding.brideName} &amp; {wedding.groomName}</dd>
                </div>
                <div><dt className="text-sm text-muted">Time zone</dt>
                  <dd>{wedding.timeZone}</dd>
                </div>
                {wedding.description && <div><dt className="text-sm text-muted">Description</dt>
                  <dd className="whitespace-pre-wrap">{wedding.description}</dd>
                </div>}
              </dl>
              <EditWedding key={user.id + wedding.id} userId={user.id} version={current.version} zones={zones}
                details={{
                  brideName: wedding.brideName, groomName: wedding.groomName, weddingDate: wedding.weddingDate,
                  city: wedding.location?.city ?? "", timeZone: wedding.timeZone,
                  title: wedding.title ?? "", description: wedding.description ?? "",
                }}
              />
              <Link href="/#sample" className="inline-flex min-h-11 items-center gap-2 font-semibold text-berry hover:underline">
                Explore the sample plan <Arrow />
              </Link>
            </div>
            <WeddingPreview
              brideName={wedding.brideName} groomName={wedding.groomName}
              title={wedding.title} date={wedding.weddingDate} city={wedding.location?.city}
            />
          </div>
        ) : (
          <Onboarding key={user.id} userId={user.id} zones={zones} />
        )}
      </main>
    </>
  );
}
