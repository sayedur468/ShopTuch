
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import { isSupabaseConfigured } from "../lib/supabase";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: string } | null)?.from;

  const safeDestination =
    from && from.startsWith("/") && !from.startsWith("//")
      ? from
      : "/account";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!isSupabaseConfigured) {
      setError("Supabase configuration is required.");
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!cleanEmail) {
  setError("Please enter your email address.");
  return;
}

if (password.length < 8) {
  setError("Password must be at least 8 characters long.");
  return;
}

if (mode === "signup" && !cleanName) {
  setError("Please enter your full name.");
  return;
}

    setBusy(true);

    try {
      if (mode === "login") {
        await signIn(cleanEmail, password);
        navigate(safeDestination, { replace: true });
      } else {
        await signUp(cleanEmail, password, cleanName);

        const currentUser = useAuthStore.getState().user;

        if (currentUser) {
          navigate("/account", { replace: true });
        } else {
          setSuccess(
            "Account registration successful. Please check your email inbox if verification is required."
          );
          setPassword("");
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setMode((old) => (old === "login" ? "signup" : "login"));
    setError("");
    setSuccess("");
    setPassword("");
    setShowPassword(false);
    setName("");
  }

  return (
    <section className="auth-wrap">
      <div className="auth-card">
        <p className="eyebrow">WELCOME TO SHOPTUCH</p>

        <h1>
          {mode === "login" ? "Sign in" : "Create an account"}
        </h1>

        <p className="muted">
          Access your orders, saved pieces and account details.
        </p>

        {!isSupabaseConfigured && (
          <div className="notice">
            Preview mode: connect Supabase environment variables to enable
            real accounts.
          </div>
        )}

        <form onSubmit={submit}>
          {mode === "signup" && (
            <label>
              Full name
              <input
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}

          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            Password
            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((old) => !old)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </label>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="muted" role="status">
              {success}
            </p>
          )}

          <button
            className="button button-dark"
            type="submit"
            disabled={busy || !isSupabaseConfigured}
          >
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <p className="switch-auth">
          {mode === "login"
            ? "New to ShopTuch?"
            : "Already have an account?"}{" "}
          <button type="button" onClick={switchMode} disabled={busy}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>

        <Link className="text-link" to="/shop">
          Continue shopping
        </Link>
      </div>
    </section>
  );
}
