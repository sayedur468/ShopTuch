import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { isSupabaseConfigured } from "../lib/supabase";
export default function LoginPage(){const [mode,setMode]=useState<"login"|"signup">("login");const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [name,setName]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const signIn=useAuthStore(s=>s.signIn);const signUp=useAuthStore(s=>s.signUp);const navigate=useNavigate();const location=useLocation();const submit=async(e:FormEvent)=>{e.preventDefault();setError("");setBusy(true);try{if(mode==="login")await signIn(email,password);else await signUp(email,password,name);navigate((location.state as {from?:string}|null)?.from??"/account");}catch(err){setError(err instanceof Error?err.message:"Something went wrong. Please try again.");}finally{setBusy(false);}};return <section className="auth-wrap"><div className="auth-card"><p className="eyebrow">WELCOME TO SHOPTUCH</p><h1>{mode==="login"?"Sign in":"Create an account"}</h1><p className="muted">Access your orders, saved pieces and account details.</p>{!isSupabaseConfigured&&<div className="notice">Preview mode: connect Supabase environment variables to enable real accounts.</div>}<form onSubmit={submit}>{mode==="signup"&&<label>Full name<input required value={name} onChange={e=>setName(e.target.value)} 
import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { isSupabaseConfigured } from "../lib/supabase";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      setError("Supabase configuration প্রয়োজন।");
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const cleanPassword = password;

    if (!cleanEmail) {
      setError("Email address দিন।");
      return;
    }

    if (cleanPassword.length < 8) {
      setError("Password কমপক্ষে ৮ অক্ষরের হতে হবে।");
      return;
    }

    if (mode === "signup" && !cleanName) {
      setError("আপনার নাম লিখুন।");
      return;
    }

    setBusy(true);

    try {
      if (mode === "login") {
        await signIn(cleanEmail, cleanPassword);
        navigate(safeDestination, { replace: true });
      } else {
        await signUp(cleanEmail, cleanPassword, cleanName);

        const currentUser = useAuthStore.getState().user;

        if (currentUser) {
          navigate("/account", { replace: true });
        } else {
          setSuccess(
            "Account registration সফল হয়েছে। Email verification প্রয়োজন হলে আপনার Email Inbox পরীক্ষা করুন।"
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
            <input
              type="password"
              required
              minLength={8}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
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
 address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label><label>Password<input type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="login"?"current-password":"new-password"}/></label>{error&&<p className="form-error">{error}</p>}<button className="button button-dark" disabled={busy||!isSupabaseConfigured}>{busy?"Please wait…":mode==="login"?"Sign in":"Create account"}</button></form><p className="switch-auth">{mode==="login"?"New to ShopTuch?":"Already have an account?"} <button onClick={()=>{setMode(mode==="login"?"signup":"login");setError("");}}>{mode==="login"?"Create an account":"Sign in"}</button></p><Link className="text-link" to="/shop">Continue shopping</Link></div></section>}
