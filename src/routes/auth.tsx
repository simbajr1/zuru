import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

function publicSiteUrl() {
  const configuredUrl = import.meta.env["VITE_SITE_URL"]?.trim();
  return (configuredUrl || window.location.origin).replace(/\/+$/, "");
}

function safeNext(next: string | undefined) {
  if (!next) return "/";
  if (!next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    next: typeof s.next === "string" ? s.next : "",
    mode: (s.mode === "signup" ? "signup" : "signin") as "signin" | "signup",
  }),
  head: () => ({
    meta: [
      { title: "Sign in or sign up | Zuru" },
      {
        name: "description",
        content: "Create a Zuru account or sign in to save events and pay for tickets faster.",
      },
      { property: "og:title", content: "Sign in or sign up | Zuru" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary";

function friendlyError(message: string) {
  if (/invalid login credentials/i.test(message)) return "Wrong email or password.";
  if (/email not confirmed/i.test(message))
    return "Please confirm your email first - check your inbox for the link.";
  if (/already registered|already been registered/i.test(message))
    return "An account with this email already exists. Try signing in.";
  if (/rate limit|too many/i.test(message)) return "Too many attempts. Please wait a minute and try again.";
  return message;
}

function AuthPage() {
  const { next, mode: initialMode } = Route.useSearch();
  const target = safeNext(next);

  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => setMode(initialMode), [initialMode]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const callbackError = params.get("error_description") ?? params.get("error");
    if (callbackError) {
      setError(friendlyError(callbackError));
      return () => {
        active = false;
      };
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setError(friendlyError(error.message));
      } else if (data.session) {
        window.location.href = target;
      }
    }).catch((error: unknown) => {
      if (active) {
        setError(error instanceof Error ? friendlyError(error.message) : "Could not check your session.");
      }
    });
    return () => {
      active = false;
    };
  }, [target]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setInfo(null);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === "signup") {
      if (password.length < 8) return setError("Use a password with at least 8 characters.");
      if (password !== confirm) return setError("The two passwords don't match.");
    }

    setBusy(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${publicSiteUrl()}/reset-password`,
        });
        if (error) return setError(friendlyError(error.message));
        return setInfo("If an account exists for that email, a reset link is on its way.");
      }

      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo:
              `${publicSiteUrl()}/auth?next=` + encodeURIComponent(target),
          },
        });
        if (error) return setError(friendlyError(error.message));
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) return setError(friendlyError(sessionError.message));
        if (data.session) return void (window.location.href = target);
        return setInfo(
          "Almost there! Check your inbox and click the link to confirm your email, then sign in.",
        );
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setError(friendlyError(error.message));
      window.location.href = target;
    } catch (error) {
      setError(error instanceof Error ? friendlyError(error.message) : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError(null);
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${publicSiteUrl()}/auth?next=` + encodeURIComponent(target),
        },
      });
      if (error) setError(friendlyError(error.message));
    } catch (error) {
      setError(error instanceof Error ? friendlyError(error.message) : "Google sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === "signin"
      ? "Welcome back"
      : mode === "signup"
        ? "Create your account"
        : "Reset your password";

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-14">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {mode === "forgot"
          ? "Enter your email and we'll send you a link to set a new password."
          : "Save events you like and pay for tickets faster with M-Pesa."}
      </p>

      {mode !== "forgot" && (
        <>
          <button
            type="button"
            onClick={google}
            disabled={busy}
            className="mt-7 inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold hover:bg-accent disabled:opacity-60"
          >
            Continue with Google
          </button>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form onSubmit={submit} className={`flex flex-col gap-3 ${mode === "forgot" ? "mt-7" : ""}`}>
        {mode === "signup" && (
          <input
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            maxLength={80}
            className={inputCls}
          />
        )}
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={inputCls}
        />
        {mode !== "forgot" && (
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              required
              minLength={mode === "signup" ? 8 : 6}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "Password (8+ characters)" : "Password"}
              className={`${inputCls} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        )}
        {mode === "signup" && (
          <input
            type={show ? "text" : "password"}
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirm password"
            className={inputCls}
          />
        )}

        {mode === "signin" && (
          <button
            type="button"
            onClick={() => switchMode("forgot")}
            className="self-end text-xs font-medium text-primary hover:underline"
          >
            Forgot password?
          </button>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}
        {info && (
          <p className="inline-flex items-start gap-2 text-sm text-primary">
            <Mail className="mt-0.5 h-4 w-4 flex-none" /> {info}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
        </button>
      </form>

      <div className="mt-5 text-sm">
        {mode === "signin" ? (
          <button onClick={() => switchMode("signup")} className="text-primary hover:underline">
            New here? Create an account
          </button>
        ) : (
          <button onClick={() => switchMode("signin")} className="text-primary hover:underline">
            {mode === "forgot" ? "Back to sign in" : "Already have an account? Sign in"}
          </button>
        )}
      </div>
    </div>
  );
}
