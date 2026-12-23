import { AccountScreen } from "@/modules/auth/account-screen";

export const metadata = {
  title: "Create your account | The Wedding Hub",
  description: "Create a Wedding Hub account to start planning your wedding together.",
};

export default function SignupPage() {
  return <AccountScreen mode="signup" />;
}
