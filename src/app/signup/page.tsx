import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import lake from "@/app/lake.png";
import { hasActiveSession, SESSION_COOKIE } from "@/modules/auth/session";
import { SignupForm } from "@/modules/auth/signup-form";
import { Brand } from "@/modules/homepage/brand";
import couple from "@/modules/homepage/lakeside-wedding.png";
import styles from "./signup.module.css";

export const metadata: Metadata = {
  title: "Create your account | The Wedding Hub",
  description: "Create a Wedding Hub account to start planning your wedding together.",
};

async function SignupContent() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const activeSession = await hasActiveSession(token).catch(() => null);
  if (activeSession === null) {
    return (
      <div role="alert" className="space-y-4">
        <h1 className="card-title">We couldn’t check your session</h1>
        <a href="/signup" className="font-semibold text-berry underline">Try again</a>
      </div>
    );
  }
  return <SignupForm activeSession={activeSession} />;
}

export default function SignupPage() {
  return (
    <main className={styles.page}>
      <div className={styles.column}>
        <header><Brand href="/" /></header>
        <div className={styles.content}><SignupContent /></div>
      </div>
      <div className={styles.arch}>
        <Image
          src={couple}
          alt=""
          fill
          sizes="(min-width: 900px) 1200px, 1px"
          className="object-cover object-[70%_center]"
        />
      </div>
      <div className={styles.lake}>
        <Image src={lake} alt="" fill sizes="(min-width: 900px) 1px, 100vw" className="object-cover object-bottom" />
      </div>
    </main>
  );
}
