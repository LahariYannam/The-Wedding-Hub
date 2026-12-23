import type { ReactNode } from "react";
import Image from "next/image";
import lake from "@/app/lake.png";
import { Brand } from "@/modules/homepage/brand";
import couple from "@/modules/homepage/lakeside-wedding.png";
import styles from "./auth.module.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className={styles.page}>
      <div className={styles.column}>
        <header><Brand href="/" /></header>
        <div className={styles.content}>{children}</div>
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
