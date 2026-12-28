import { AccountScreen } from "@/modules/auth/account-screen";

export const metadata = {
  title: "Sign in | The Wedding Hub",
  description: "Sign in to continue planning your wedding.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { afterReset } = await searchParams;
  return <AccountScreen mode="login" afterReset={afterReset === "1"} />;
}
