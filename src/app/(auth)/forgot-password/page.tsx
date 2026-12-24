import { AuthForm } from "@/modules/auth/auth-form";

export const metadata = {
  title: "Forgot password? | The Wedding Hub",
  description: "Request a password reset link for your account.",
};

export default function ForgotPasswordPage() {
  return <AuthForm mode="forgot-password" />;
}
