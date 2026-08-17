import { redirect } from "next/navigation";
import { AppHeader } from "../locava/app-header";
import { getSession } from "../../lib/auth";

export default async function ProtectedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession({ renew: false });
  if (!user) redirect("/login");
  return <main className="app-shell"><AppHeader user={user} />{children}</main>;
}
