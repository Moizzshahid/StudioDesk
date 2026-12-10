"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, ArrowUpRight, Chrome, Eye, EyeOff, Layers3, LockKeyhole,
  Mail, ShieldCheck,
} from "lucide-react";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import StudioMark from "@/components/StudioMark";

const SIGNUP_EMAIL_COOLDOWN_SECONDS = 60;

const STUDIODESK_PRODUCTION_URL = "https://studiodesk-delta.vercel.app";

function getEmailConfirmationRedirect() {
  // Always complete signup on the public StudioDesk site, even when signup
  // was initiated from a local development browser.
  return `${STUDIODESK_PRODUCTION_URL}/email-confirmed`;
}

function getFriendlyAuthError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : "";
  const isNetworkFailure =
    error instanceof TypeError ||
    /failed to fetch|networkerror|load failed|fetch failed|network request failed|timed out/i.test(message);

  if (isNetworkFailure) {
    return "StudioDesk couldn't reach its sign-in service. Check the internet connection and try again. If the problem continues, try another network or ask the network administrator to allow access to Supabase.";
  }

  return message || fallback;
}

function isEmailSendLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
  const message = "message" in error ? String((error as { message?: unknown }).message ?? "") : "";
  return code === "over_email_send_rate_limit" || /email rate limit exceeded/i.test(message);
}

function getRateLimitSeconds(error: unknown): number | null {
  if (!error || typeof error !== "object" || !("message" in error)) return null;
  const message = String((error as { message?: unknown }).message ?? "");
  const match = message.match(/after\s+(\d+)\s+seconds?/i);
  if (match) return Math.max(1, Number(match[1]));
  const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
  if (code === "over_email_send_rate_limit" || /email rate limit exceeded/i.test(message)) {
    return SIGNUP_EMAIL_COOLDOWN_SECONDS;
  }
  return null;
}

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [emailLimitReached, setEmailLimitReached] = useState(false);

  // Supabase stores browser sessions across tabs. When the confirmation link
  // is completed in the email tab, this tab receives SIGNED_IN and opens the workspace.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) router.replace("/dashboard");
    });
    return () => subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((remaining) => Math.max(0, remaining - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown > 0]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setEmailLimitReached(false);
    try {
      if (!supabaseConfigured) throw new Error("Connect Supabase first. See README.md.");
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: getEmailConfirmationRedirect(),
            data: {
              full_name: name.trim(),
              workspace_name: name.trim() ? name.trim() + "'s Studio" : undefined,
            },
          },
        });
        if (error) throw error;
        if (data.session) { router.replace("/dashboard"); return; }
        setConfirmationEmail(email.trim());
        setPendingConfirmation(true);
        setResendCooldown(SIGNUP_EMAIL_COOLDOWN_SECONDS);
        setMessage("");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace("/dashboard");
      }
    } catch (error) {
      if (mode === "signup" && isEmailSendLimitError(error)) {
        setEmailLimitReached(true);
        setMessage("StudioDesk has reached its hourly email confirmation limit. We couldn't send your verification email. You can continue securely with Google, or try email signup again later.");
      } else {
        const retrySeconds = getRateLimitSeconds(error);
        if (mode === "signup" && retrySeconds !== null) {
          setConfirmationEmail(email.trim());
          setPendingConfirmation(true);
          setResendCooldown(retrySeconds);
          setMessage("StudioDesk is protecting your inbox from repeated requests. You can request another confirmation email when the timer finishes.");
        } else {
          setMessage(getFriendlyAuthError(error, "Something went wrong. Please try again."));
        }
      }
    } finally { setBusy(false); }
  }

  async function resendConfirmation() {
    if (!confirmationEmail || resendCooldown > 0 || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: confirmationEmail,
        options: { emailRedirectTo: getEmailConfirmationRedirect() },
      });
      if (error) {
        const retrySeconds = getRateLimitSeconds(error);
        if (retrySeconds !== null) {
          setResendCooldown(retrySeconds);
          setMessage("Please wait for the security cooldown before requesting another email.");
          return;
        }
        throw error;
      }
      setResendCooldown(SIGNUP_EMAIL_COOLDOWN_SECONDS);
      setMessage("A fresh confirmation email has been sent. Check your inbox and spam folder.");
    } catch (error) {
      setMessage(getFriendlyAuthError(error, "Could not resend the confirmation email."));
    } finally { setBusy(false); }
  }

  async function signInWithGoogle() {
    setBusy(true);
    setMessage("");
    try {
      if (!supabaseConfigured) throw new Error("Connect Supabase first. See README.md.");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch (error) {
      setMessage(getFriendlyAuthError(error, "Google sign-in could not be started."));
      setBusy(false);
    }
  }

  async function sendReset() {
    setBusy(true); setMessage("");
    try {
      if (!email.trim()) throw new Error("Enter your email address first.");
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: typeof window !== "undefined" ? window.location.origin + "/reset-password" : undefined,
      });
      if (error) throw error;
      setResetSent(true);
      setMessage("If an account exists for this address, a password reset email is on its way.");
    } catch (error) {
      setMessage(getFriendlyAuthError(error, "Could not send the reset email."));
    } finally { setBusy(false); }
  }

  return (
    <main className="auth auth-premium auth-v2">
      <section className="auth-v2-story">
        <header className="auth-v2-brand">
          <StudioMark className="auth-brand-mark" />
          <span>StudioDesk</span>
          <small>CREATIVE OPERATIONS</small>
        </header>

        <div className="auth-v2-copy">
          <div className="auth-v2-eyebrow"><span className="auth-v2-pulse"/> A workspace that thinks with you</div>
          <h1>Make room for<br/><em>meaningful</em><br/>work.</h1>
          <p className="auth-v2-intro">The best work happens when everything has its place — your projects, your people, and the little details worth remembering.</p>

          <div className="auth-v2-points">
            <div className="auth-v2-point"><span><Layers3 size={16}/></span><div><b>Everything in its place</b><small>Projects, notes and deliverables, connected.</small></div></div>
            <div className="auth-v2-point"><span><ShieldCheck size={16}/></span><div><b>Your work stays yours</b><small>A private space, made for your studio.</small></div></div>
          </div>
        </div>

        <div className="auth-v2-floating auth-v2-floating-top" aria-hidden="true">
          <span className="auth-v2-float-icon"><Layers3 size={14}/></span>
          <span><small>STUDIO MEMORY</small><b>The details that matter.</b></span>
          <span className="auth-v2-float-dot"/>
        </div>
        <div className="auth-v2-floating auth-v2-floating-bottom" aria-hidden="true">
          <span className="auth-v2-mini-check"><ShieldCheck size={14}/></span>
          <span><small>YOUR WORKSPACE</small><b>Quietly in sync.</b></span>
        </div>
        <footer className="auth-v2-story-footer">
          <span>THOUGHTFULLY BUILT FOR INDEPENDENT STUDIOS</span>
          <span>01 <i/> 03</span>
        </footer>
        <div className="auth-v2-orbit auth-v2-orbit-a"/>
        <div className="auth-v2-orbit auth-v2-orbit-b"/>
        <div className="auth-v2-grain"/>
      </section>

      <section className="auth-v2-panel">
        <div className="auth-v2-panel-top">
          <span><span className="auth-v2-status-dot"/> WORKSPACE ACCESS</span>
          <span className="auth-v2-secure"><ShieldCheck size={13}/> SECURE SIGN IN</span>
        </div>
        <div className="auth-v2-form-wrap">
          <div className="auth-v2-form-heading">
            <div className="auth-v2-symbol"><StudioMark/></div>
            <div className="auth-v2-kicker">{pendingConfirmation ? "EMAIL CONFIRMATION" : mode === "login" ? "WELCOME BACK" : "A GOOD PLACE TO BEGIN"}</div>
            <h2>{pendingConfirmation ? "You're almost in." : mode === "login" ? "Good to have you back." : "Let's make it official."}</h2>
            <p className="auth-subtitle">{pendingConfirmation ? `We sent a confirmation link to ${confirmationEmail}. Open it to verify your email and finish setting up your StudioDesk account.` : mode === "login" ? "Pick up where you left off. Your workspace is right where you left it." : "Create your account and give your best work a place to grow."}</p>
          </div>

          {pendingConfirmation ? (
            <div className="auth-premium-form auth-v2-fields">
              <div className="auth-v2-confirm-card">
                <span className="auth-v2-confirm-icon"><Mail size={18}/></span>
                <div><b>Check your inbox</b><small>{message || "Your registration is ready. Confirm your email address to continue."}</small></div>
              </div>
              <button className="auth-submit auth-v2-primary" type="button" onClick={() => void resendConfirmation()} disabled={busy || resendCooldown > 0}>
                {busy ? "Sending…" : resendCooldown > 0 ? `Resend email in ${resendCooldown}s` : "Resend confirmation email"}
                <ArrowRight size={16}/>
              </button>
              <div className="auth-v2-mode-foot"><span>Using a different email?</span><button type="button" onClick={() => { setPendingConfirmation(false); setMode("signup"); setMessage(""); setResendCooldown(0); }}>Change details <ArrowUpRight size={13}/></button></div>
            </div>
          ) : (
            <>
              <div className="auth-v2-mode-switch" role="group" aria-label="Choose account action">
                <button type="button" className={mode === "login" ? "active" : ""} onClick={() => {setMessage("");setEmailLimitReached(false);setMode("login");}}>Sign in</button>
                <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => {setMessage("");setEmailLimitReached(false);setMode("signup");}}>Create account</button>
              </div>
              <form onSubmit={submit} className="auth-premium-form auth-v2-fields">
                {mode === "signup" && <label>Your name<div className="auth-input"><input required maxLength={120} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="How should we address you?"/></div></label>}
                <label>Email address<div className="auth-input"><Mail size={16}/><input type="email" required maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@studio.com"/></div></label>
                <label>Password<div className="auth-input"><LockKeyhole size={16}/><input type={showPassword?"text":"password"} minLength={6} required autoComplete={mode==="login"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></label>
                {mode==="login"&&<div className="auth-v2-forgot"><span>Having trouble getting in?</span><button type="button" onClick={()=>void sendReset()} disabled={busy||resetSent}>{resetSent?"Email requested":"Reset password"}</button></div>}
                <button className="auth-submit auth-v2-primary" disabled={busy}>{busy ? <><span className="auth-v2-spinner"/> Just a moment…</> : mode==="login" ? "Continue to your workspace" : "Create your workspace"}<ArrowRight size={16}/></button>
              </form>

              <div className="auth-v2-divider"><span/> <small>OR CONTINUE WITH</small> <span/></div>
              <button className="auth-google auth-v2-google" type="button" onClick={() => void signInWithGoogle()} disabled={busy}>
                <Chrome size={17}/><span>Continue with Google</span><ArrowUpRight size={14}/>
              </button>
              {message&&<div className="auth-message" role="status" aria-live="polite">{message}</div>}
              {emailLimitReached&&<button className="auth-google auth-v2-google auth-v2-google-fallback" type="button" onClick={() => void signInWithGoogle()} disabled={busy}><Chrome size={17}/><span>Continue with Google instead</span><ArrowUpRight size={14}/></button>}
              <div className="auth-v2-terms"><ShieldCheck size={13}/> Your workspace is private. Your work stays yours.</div>
            </>
          )}
        </div>
        <footer className="auth-v2-panel-footer"><span>STUDIODESK</span><i/> A CLEARER WAY TO CREATE</footer>
      </section>
    </main>
  );
}
}