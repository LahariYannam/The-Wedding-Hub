import { AccountScreen } from "@/modules/auth/account-screen";

export const metadata = {
  title: "My account | The Wedding Hub",
  robots: { index: false },
};

export default function AccountPage() {
  return <AccountScreen mode="account" />;
}
