import type { FormEvent } from "react";
import { BrandMark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";

type Props = {
  email: string;
  otp: string;
  step: "email" | "otp";
  notice: string;
  isLoading: boolean;
  onEmailChange: (value: string) => void;
  onOtpChange: (value: string) => void;
  onStepChange: (step: "email" | "otp") => void;
  onNoticeChange: (notice: string) => void;
  onRequestOtp: (event: FormEvent) => void;
  onVerifyOtp: (event: FormEvent) => void;
  onResendOtp: () => void;
};

export function AuthLoading() {
  return <main className="auth-loading" role="status"><BrandMark priority /><p>Loading Locava…</p></main>;
}

export function AuthView(props: Props) {
  const { email, otp, step, notice, isLoading, onEmailChange, onOtpChange, onStepChange, onNoticeChange, onRequestOtp, onVerifyOtp, onResendOtp } = props;
  return (
    <main className="access-page">
      <section className="access-card">
        <div className="brand-lockup"><BrandMark priority /><span>Locava</span></div>
        <ThemeToggle className="access-theme-toggle" />
        <div className="access-copy">
          <p className="eyebrow">Your local live feed</p>
          <h1>Know what’s happening nearby.</h1>
          <p>Real-time location updates, shared by people who are already there.</p>
        </div>
        {step === "email" ? (
          <form onSubmit={onRequestOtp} className="access-form">
            <label htmlFor="email">Email address</label>
            <div className="phone-field">
              <span>@</span>
              <input id="email" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={(event) => onEmailChange(event.target.value)} />
            </div>
            <button disabled={isLoading} className="primary-button" type="submit">{isLoading ? "Sending code…" : "Continue with email"} <span>→</span></button>
            <p className="form-note">We’ll email you a secure one-time sign-in code.</p>
            {notice && <p className="notice error">{notice}</p>}
          </form>
        ) : (
          <form onSubmit={onVerifyOtp} className="access-form otp-form">
            <button type="button" className="auth-back" onClick={() => { onStepChange("email"); onNoticeChange(""); }}>← Change email</button>
            <label htmlFor="otp">Enter your six-digit code</label>
            <p className="otp-sent">Sent to <b>{email}</b></p>
            <input className="otp-input" id="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="000000" value={otp} onChange={(event) => onOtpChange(event.target.value.replace(/\D/g, ""))} />
            <button disabled={isLoading || otp.length !== 6} className="primary-button" type="submit">{isLoading ? "Verifying…" : "Verify and sign in"} <span>→</span></button>
            <button disabled={isLoading} type="button" className="resend-button" onClick={onResendOtp}>Send a new code</button>
            {notice && <p className={notice.startsWith("We sent") ? "notice" : "notice error"}>{notice}</p>}
          </form>
        )}
      </section>
      <aside className="access-visual" aria-hidden="true">
        <div className="pulse pulse-one" /><div className="pulse pulse-two" /><div className="pulse pulse-three" />
        <ActivityCard className="fc-one" color="amber" title="Traffic moving slowly" detail="1.2 km away · 8m ago" />
        <ActivityCard className="fc-two" color="green" title="Pop-up market open" detail="3.8 km away · 21m ago" />
        <ActivityCard className="fc-three" color="red" title="Road partially flooded" detail="7.4 km away · 39m ago" />
        <div className="visual-caption"><span className="live-dot" /> Live updates around you</div>
      </aside>
    </main>
  );
}

function ActivityCard({ className, color, title, detail }: { className: string; color: string; title: string; detail: string }) {
  return <div className={`floating-card ${className}`}><span className={`activity-dot ${color}`} /><div><b>{title}</b><small>{detail}</small></div></div>;
}
