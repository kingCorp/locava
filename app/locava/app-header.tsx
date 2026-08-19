"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "./types";
import { BrandMark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";

export function AppHeader({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      <header className="topbar">
        <Link className="brand-lockup brand-button" href="/" aria-label="Locava home">
          <BrandMark priority /><span className="brand-name">Locava</span>
        </Link>
        <div className="top-actions">
          <nav className="desktop-nav" aria-label="Main navigation">
            <NavLink href="/" isActive={pathname === "/"} icon="⌖">Explore</NavLink>
            <NavLink href="/my-reports" isActive={pathname === "/my-reports"} icon="▤">My reports</NavLink>
            <NavLink href="/settings/notifications" isActive={pathname === "/settings/notifications"} icon="◇">Notifications</NavLink>
          </nav>
          <ThemeToggle />
          <button
            className="sign-out-button inline-flex min-h-10 items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 text-xs font-extrabold text-emerald-800 shadow-sm hover:border-emerald-300 hover:bg-emerald-50"
            aria-label={`Sign out ${user.email}`}
            title={`Signed in as ${user.email}`}
            onClick={() => void signOut()}
          >
            <span aria-hidden="true" className="text-base leading-none">↪</span>
            <span>Sign out</span>
          </button>
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <NavLink href="/" isActive={pathname === "/"} icon="⌖">Explore</NavLink>
        <NavLink href="/my-reports" isActive={pathname === "/my-reports"} icon="▤">Reports</NavLink>
        <NavLink href="/settings/notifications" isActive={pathname === "/settings/notifications"} icon="◇">Alerts</NavLink>
      </nav>
    </>
  );
}

function NavLink({ href, isActive, icon, children }: { href: string; isActive: boolean; icon: string; children: React.ReactNode }) {
  return <Link className={`nav-link ${isActive ? "active" : ""}`} href={href}><span className="nav-icon" aria-hidden="true">{icon}</span><span>{children}</span></Link>;
}
