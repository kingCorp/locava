import { FormEvent, useCallback, useEffect, useState } from "react";
import type { ApiResponse, User } from "./types";

type Options = { onNotice: (message: string) => void; onReset: () => void };

export function useAuth({ onNotice, onReset }: Options) {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetSession = useCallback((message = "") => {
    setUser(null);
    setStep("email");
    onReset();
    onNotice(message);
  }, [onNotice, onReset]);

  const authenticatedFetch = useCallback(async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await fetch(input, init);
    if (response.status === 401) {
      resetSession("Your session has expired. Enter your email to sign in again.");
      throw new Error("Your session has expired.");
    }
    return response;
  }, [resetSession]);

  useEffect(() => {
    async function restoreSession() {
      try {
        const response = await fetch("/api/auth/me");
        if (response.ok) {
          const result = (await response.json()) as ApiResponse<{ user: User }>;
          setUser(result.data?.user ?? null);
        }
      } finally {
        setIsAuthLoading(false);
      }
    }
    void restoreSession();
  }, []);

  const sendOtp = useCallback(async () => {
    setIsSubmitting(true);
    onNotice("");
    try {
      const response = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as ApiResponse<{ requiresOtp: boolean }>;
      if (!response.ok) throw new Error(result.message || "Could not send your code.");
      setStep("otp");
      onNotice(result.message);
    } catch (error) {
      onNotice(error instanceof Error ? error.message : "Could not send your code.");
    } finally {
      setIsSubmitting(false);
    }
  }, [email, onNotice]);

  function requestOtp(event: FormEvent) {
    event.preventDefault();
    void sendOtp();
  }

  async function verifyOtp(event: FormEvent) {
    event.preventDefault();
    setIsSubmitting(true);
    onNotice("");
    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, code: otp }),
      });
      const result = (await response.json()) as ApiResponse<{ user: User }>;
      if (!response.ok || !result.data?.user) throw new Error(result.message || "That code could not be verified.");
      setUser(result.data.user);
      setOtp("");
      onNotice("");
    } catch (error) {
      onNotice(error instanceof Error ? error.message : "That code could not be verified.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    resetSession();
  }

  return { user, email, setEmail, otp, setOtp, step, setStep, isAuthLoading, isSubmitting, sendOtp, requestOtp, verifyOtp, signOut, authenticatedFetch };
}

