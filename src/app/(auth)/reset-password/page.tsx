import type { Metadata } from "next";
import { ResetScreen } from "@/modules/auth/reset-screen";

export const metadata: Metadata = {
  title: "Reset password | The Wedding Hub",
  description: "Choose a new password for your account.",
  referrer: "no-referrer",
  robots: { index: false },
};

export default function ResetPasswordPage() {
  return <ResetScreen />;
}
