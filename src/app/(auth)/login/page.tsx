import { AccountScreen } from "@/modules/auth/account-screen";

export const metadata = {
  title: "Sign in | The Wedding Hub",
  description: "Sign in to continue planning your wedding.",
};

export default function LoginPage() {
  return <AccountScreen mode="login" />;
}
