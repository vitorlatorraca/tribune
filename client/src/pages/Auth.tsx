import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/stores/auth";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TurnstileWidget, turnstileSiteKey } from "@/components/Turnstile";
import { Link, useNavigate } from "react-router-dom";

export function LoginPage() {
  const setUser = useAuthStore((s) => s.setUser);
  const enterDemo = useAuthStore((s) => s.enterDemo);
  const enterDemoAccount = useAuthStore((s) => s.enterDemoAccount);
  const navigate = useNavigate();
  // Demo credentials are only pre-filled in local development builds.
  const [email, setEmail] = useState(import.meta.env.DEV ? "fan@tribune.app" : "");
  const [password, setPassword] = useState(import.meta.env.DEV ? "password123" : "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resent, setResent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { user } = await api.login({
        email,
        password,
        turnstileToken: turnstileToken ?? undefined,
      });
      setUser(user);
      navigate(user.teamSlug ? "/dashboard" : "/select-club");
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      const apiUnavailable =
        err instanceof TypeError ||
        /fetch|timeout|Internal server|ECONNREFUSED|503|502/i.test(message);
      if (apiUnavailable) {
        const demoUser = enterDemoAccount(email, password);
        if (demoUser) {
          navigate(demoUser.teamSlug ? "/dashboard" : "/select-club");
          return;
        }
        setError(
          import.meta.env.DEV
            ? "API offline — use demo credentials or Continue in demo mode."
            : "We couldn't reach the server. Try again, or continue in demo mode.",
        );
      } else {
        if ((err as { code?: string }).code === "email_unverified") setNeedsVerification(true);
        setError(message || "Invalid email or password");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame title="Welcome back" subtitle="Log in to your terrace.">
      {import.meta.env.DEV && (
        <div className="mb-4 rounded-xl border border-floodlight/15 bg-floodlight/5 px-3 py-2.5 text-xs text-muted">
          Demo account (local only):{" "}
          <span className="font-semibold text-ink">fan@tribune.app</span> /{" "}
          <span className="font-semibold text-ink">password123</span>
        </div>
      )}
      <form className="space-y-3" onSubmit={onSubmit}>
        <Input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="text-sm text-attention">{error}</p>}
        {needsVerification &&
          (resent ? (
            <p className="text-sm text-muted">Verification email sent. Check your inbox.</p>
          ) : (
            <button
              type="button"
              className="text-sm underline"
              onClick={async () => {
                await api.resendVerification(email, turnstileToken ?? undefined).catch(() => {});
                setResent(true);
              }}
            >
              Resend verification email
            </button>
          ))}
        <TurnstileWidget onToken={setTurnstileToken} />
        <Button className="w-full" disabled={loading || Boolean(turnstileSiteKey && !turnstileToken)}>
          {loading ? "Signing in…" : "Log in"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        <Link to="/forgot-password" className="underline">
          Forgot password?
        </Link>
        {" · "}
        <Link to="/signup" className="underline">
          Create account
        </Link>
      </p>
      <button
        type="button"
        className="mt-4 w-full text-center text-xs text-muted underline"
        onClick={() => {
          enterDemo("arsenal");
          navigate("/dashboard");
        }}
      >
        Continue in demo mode
      </button>
    </AuthFrame>
  );
}

export function SignupPage() {
  const setUser = useAuthStore((s) => s.setUser);
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);
  const [resent, setResent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { user, emailVerificationRequired } = await api.signup({
        email,
        password,
        handle,
        displayName,
        turnstileToken: turnstileToken ?? undefined,
      });
      if (emailVerificationRequired) {
        setCheckEmail(true);
        return;
      }
      setUser(user);
      navigate("/select-club");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  if (checkEmail) {
    return (
      <AuthFrame title="Check your email" subtitle="One last step to finish your account.">
        <p className="text-sm text-muted">
          We sent a verification link to <span className="font-semibold text-ink">{email}</span>.
          Open it within 24 hours, then you are in.
        </p>
        {resent ? (
          <p className="mt-4 text-sm text-muted">Verification email sent again. Check your inbox.</p>
        ) : (
          <button
            type="button"
            className="mt-4 text-sm underline"
            onClick={async () => {
              await api.resendVerification(email, turnstileToken ?? undefined).catch(() => {});
              setResent(true);
            }}
          >
            Resend verification email
          </button>
        )}
        <p className="mt-4 text-center text-sm text-muted">
          <Link to="/login" className="underline">
            Back to log in
          </Link>
        </p>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Create your account" subtitle="Then pick your Premier League club.">
      <form className="space-y-3" onSubmit={onSubmit}>
        <Input
          placeholder="Display name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          required
        />
        <Input
          placeholder="Handle"
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          required
        />
        <Input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          placeholder="Password (min 8)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
        {error && <p className="text-sm text-attention">{error}</p>}
        <TurnstileWidget onToken={setTurnstileToken} />
        <Button className="w-full" disabled={loading || Boolean(turnstileSiteKey && !turnstileToken)}>
          {loading ? "Creating…" : "Sign up"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link to="/login" className="underline">
          Log in
        </Link>
      </p>
    </AuthFrame>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.forgotPassword(email, turnstileToken ?? undefined);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    }
  }

  return (
    <AuthFrame title="Reset password" subtitle="We’ll email you a link to choose a new password.">
      {done ? (
        <p className="text-sm text-muted">If that email has an account, a reset link is on its way.</p>
      ) : (
        <form className="space-y-3" onSubmit={onSubmit}>
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {error && <p className="text-sm text-attention">{error}</p>}
          <TurnstileWidget onToken={setTurnstileToken} />
          <Button className="w-full" disabled={Boolean(turnstileSiteKey && !turnstileToken)}>
            Send reset link
          </Button>
        </form>
      )}
      <p className="mt-4 text-center text-sm text-muted">
        <Link to="/login" className="underline">
          Back to login
        </Link>
      </p>
    </AuthFrame>
  );
}

export function ResetPasswordPage() {
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame title="Choose a new password" subtitle="Use the link from your email.">
      {!token ? (
        <p className="text-sm text-muted">This reset link is missing its token. Request a new one.</p>
      ) : done ? (
        <p className="text-sm text-muted">Password updated. You can log in now.</p>
      ) : (
        <form className="space-y-3" onSubmit={onSubmit}>
          <Input
            type="password"
            placeholder="New password (min 8)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
          {error && <p className="text-sm text-attention">{error}</p>}
          <Button className="w-full" disabled={loading}>
            {loading ? "Saving…" : "Set new password"}
          </Button>
        </form>
      )}
      <p className="mt-4 text-center text-sm text-muted">
        <Link to="/login" className="underline">
          Back to login
        </Link>
      </p>
    </AuthFrame>
  );
}

export function VerifyEmailPage() {
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const setUser = useAuthStore((s) => s.setUser);
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const attempted = useRef(false);

  useEffect(() => {
    if (!token || attempted.current) return;
    attempted.current = true;
    api
      .verifyEmail(token)
      .then(({ user }) => {
        setUser(user);
        navigate(user.teamSlug ? "/dashboard" : "/select-club", { replace: true });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Verification failed"));
  }, [token, navigate, setUser]);

  return (
    <AuthFrame title="Verify your email" subtitle="Confirming your Tribune account.">
      {!token ? (
        <p className="text-sm text-muted">This verification link is missing its token.</p>
      ) : error ? (
        <>
          <p className="text-sm text-attention">{error}</p>
          <p className="mt-4 text-sm text-muted">
            <Link to="/login" className="underline">
              Log in
            </Link>{" "}
            to request a new verification email.
          </p>
        </>
      ) : (
        <p className="text-sm text-muted">Verifying…</p>
      )}
    </AuthFrame>
  );
}

function AuthFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-sm">
        <Link to="/" className="font-display text-2xl italic">
          Tribune
        </Link>
        <h1 className="mt-4 text-xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
