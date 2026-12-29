import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "./auth-form";
import { currentUser } from "./current-user";
import { SignOut } from "./sign-out";

type AccountScreenProps =
  | { mode: "signup"; afterReset?: never }
  | { mode: "login"; afterReset?: boolean };

export async function AccountScreen({ mode, afterReset }: AccountScreenProps) {
  const user = await currentUser();
  if (user === undefined) {
    return (
      <div role="alert" className="space-y-4">
        <h1>We couldn’t check your session</h1>
        <a href={afterReset ? "/login?afterReset=1" : `/${mode}`} className="font-semibold text-berry underline">Try again</a>
      </div>
    );
  }
  // Resetting a password revokes only that account's sessions. Keep another
  // user's session intact until they explicitly choose to switch.
  if (afterReset && user) {
    return (
      <div className="space-y-5">
        <h1>Switch <em>accounts?</em></h1>
        <p className="text-lg text-muted">
          This browser is signed in as <strong className="wrap-anywhere text-plum">{user.name}</strong>.
          To use your new password, sign out of the current account across all tabs in this browser.
        </p>
        <SignOut switchAccount />
        <Link href="/account" className="inline-flex min-h-11 items-center font-bold text-berry hover:underline">
          Keep using this account
        </Link>
      </div>
    );
  }
  if (user) redirect("/account");
  return <AuthForm mode={mode} />;
}
