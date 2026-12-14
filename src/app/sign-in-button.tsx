"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Spinner } from "@/components/action-feedback";
import { signInReturnUrl } from "@/lib/admin/sign-in-return";

export default function SignInButton({ label = "Sign in", className = "text-button", initialError, onStart }: {
  label?: string;
  className?: string;
  initialError?: string;
  /** Runs just before leaving for Google (e.g. to remember where the visitor was). */
  onStart?: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(initialError);

  async function signIn() {
    if (pending) return;
    setPending(true);
    setError(undefined);

    try {
      onStart?.();
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: signInReturnUrl(window.location.origin) },
      });
      if (error) throw error;
    } catch {
      setError("We couldn't start sign-in. Please try again.");
      setPending(false);
    }
  }

  return (
    <>
      <button className={className} type="button" onClick={signIn} disabled={pending} aria-busy={pending}>
        {pending && <Spinner />}
        <span className="button-label" key={String(pending)}>{pending ? "Opening Google…" : label}</span>
      </button>
      {error && <span className="sign-in-error" role="alert">{error}</span>}
    </>
  );
}
