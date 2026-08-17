"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "./types";

export function AppHeader({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="topbar">
      <Link className="brand-lockup brand-button" href="/">
        <span className="brand-mark">L</span><span>Locava</span>
      </Link>
      <div className="top-actions">
        <Link className={`my-reports-link ${pathname === "/my-reports" ? "active" : ""}`} href="/my-reports">My reports</Link>
        <Link className={`my-reports-link ${pathname === "/settings/notifications" ? "active" : ""}`} href="/settings/notifications">Notifications</Link>
        <button className="avatar" aria-label="Sign out" title={`Sign out ${user.email}`} onClick={() => void signOut()}>{user.email.slice(0, 2)}</button>
      </div>
    </header>
  );
}
