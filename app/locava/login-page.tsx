"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthLoading, AuthView } from "./auth-view";
import { useAuth } from "./use-auth";

export function LoginPage() {
  const [notice, setNotice] = useState("");
  const router = useRouter();
  const auth = useAuth({ onNotice: setNotice, onReset: () => undefined });

  useEffect(() => {
    if (!auth.user) return;
    router.replace("/");
    router.refresh();
  }, [auth.user, router]);

  if (auth.isAuthLoading || auth.user) return <AuthLoading />;
  return (
    <AuthView
      email={auth.email}
      otp={auth.otp}
      step={auth.step}
      notice={notice}
      isLoading={auth.isSubmitting}
      onEmailChange={auth.setEmail}
      onOtpChange={auth.setOtp}
      onStepChange={auth.setStep}
      onNoticeChange={setNotice}
      onRequestOtp={auth.requestOtp}
      onVerifyOtp={auth.verifyOtp}
      onResendOtp={() => void auth.sendOtp()}
    />
  );
}
