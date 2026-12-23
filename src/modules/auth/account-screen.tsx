import Link from "next/link";
import { redirect } from "next/navigation";
import { Arrow } from "@/modules/homepage/brand";
import { AuthForm } from "./auth-form";
import { currentUser } from "./current-user";
import { SignOut } from "./sign-out";

export async function AccountScreen({ mode }: { mode: "signup" | "login" | "account" }) {
  const user = await currentUser();
  if (user === undefined) {
    return (
      <div role="alert" className="space-y-4">
        <h1>We couldn’t check your session</h1>
        <a href={`/${mode}`} className="font-semibold text-berry underline">Try again</a>
      </div>
    );
  }
  if (mode !== "account") {
    if (user) redirect("/account");
    return <AuthForm mode={mode} />;
  }
  if (!user) redirect("/login");

  return (
    <div className="space-y-5">
      <h1>Your account is <em>ready</em></h1>
      <p className="text-lg text-muted">
        You’re signed in as <strong className="text-plum">{user.name}</strong> ({user.email}).
      </p>
      <p className="text-lg text-muted">
        Wedding setup is coming soon. In the meantime, explore the sample plan to see how it works.
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href="/#sample" className="primary-action">Explore the sample plan <Arrow /></Link>
        <SignOut />
      </div>
    </div>
  );
}
