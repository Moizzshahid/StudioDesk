"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MailWarning } from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type ConfirmationStatus = "checking" | "fallback" | "error";

export default function EmailConfirmedPage() {
  const router = useRouter();
  const [status, setStatus] = useState<ConfirmationStatus>("checking");
  const [detail, setDetail] = useState("");

  useEffect(() => {
    let active = true;

    async function finishConfirmation() {
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const errorDescription = hash.get("error_description");
      const errorCode = hash.get("error_code");

      if (errorDescription || errorCode) {
        if (active) {
          setStatus("error");
          setDetail(errorDescription || "This confirmation link is invalid or has expired. Request a fresh email and try again.");
        }
        return;
      }

      // Supabase processes the confirmation token and persists the new session.
      // Reuse that session so the person does not have to enter their details again.
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;

      if (error) {
        setStatus("error");
        setDetail("We couldn't verify this link. It may have expired or already been used.");
        return;
      }

      window.history.replaceState({}, document.title, window.location.pathname);

      if (data.session) {
        router.replace("/dashboard");
        return;
      }

      // Some confirmation configurations verify the email without returning
      // a browser session. In that case, give clear next steps instead.
      setStatus("fallback");
    }

    void finishConfirmation();
    return () => { active = false; };
  }, [router]);

  const isError = status === "error";

  return (
    <main className="auth auth-premium reset-auth">
      <section className="auth-panel">
        <div className="auth-box">
          <div className="auth-symbol">
            {isError ? <MailWarning size={20}/> : <CheckCircle2 size={20}/>}
          </div>
          <div className="auth-kicker">STUDIODESK ACCOUNT</div>
          <h2>
            {status === "checking"
              ? "Confirming your email…"
              : isError
                ? "This link needs attention."
                : "Your account is ready."}
          </h2>
          <p className="auth-subtitle">
            {status === "checking"
              ? "We're finishing your email confirmation. This should only take a moment."
              : isError
                ? detail
                : "Your email address has been confirmed and your account has been created. Sign in using the email address and password you chose during sign-up."}
          </p>
          {status !== "checking" && (
            <Link className="auth-submit" href="/login">
              {isError ? "Return to sign in" : "Continue to sign in"}
              <ArrowRight size={16}/>
            </Link>
          )}
        </div>
        <div className="auth-panel-footer">STUDIODESK <span>·</span> A CLEARER WAY TO CREATE</div>
      </section>
    </main>
  );
}
