import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "../../lib/auth";
import { LoginPage } from "../locava/login-page";

export const metadata: Metadata = { title: "Sign in — Locava" };

export default async function LoginRoute() {
  if (await getSession({ renew: false })) redirect("/");
  return <LoginPage />;
}
