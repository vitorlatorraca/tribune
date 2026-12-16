import { api, ApiError } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/stores/auth";
import { useState, type FormEvent, type ReactNode } from "react";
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

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { user } = await api.login({ email, password });
      setUser(user);
      navigate(user.teamSlug ? "/" : "/select-club");
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      const apiUnavailable = err instanceof ApiError && err.unreachable;
      if (apiUnavailable) {
        const demoUser = enterDemoAccount(email, password);
        if (demoUser) {
          navigate(demoUser.teamSlug ? "/" : "/select-club");
          return;
        }
        setError(
          import.meta.env.DEV
            ? "API offline — use demo credentials or Continue in demo mode."
            : "We couldn't reach the server. Try again, or continue in demo mode.",
        );
      } else {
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
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          autoComplete="current-password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && (
          <p role="alert" className="text-sm text-attention">
            {error}
          </p>
        )}
        <Button className="w-full" disabled={loading}>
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
          navigate("/");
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
  const [conflict, setConflict] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setConflict(false);
    try {
      const { user } = await api.signup({
        email: email.trim(),
        password,
        // People type "@handle" or capitals; the server stores lowercase.
        handle: handle.trim().replace(/^@+/, "").toLowerCase(),
        displayName: displayName.trim(),
      });
      setUser(user);
      navigate("/select-club");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setConflict(true);
      setError(err instanceof Error ? err.message : "Sign up failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame title="Create your account" subtitle="Then pick your Premier League club.">
      <form className="space-y-3" onSubmit={onSubmit}>
        <Input
          autoComplete="name"
          placeholder="Display name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          required
          minLength={2}
          maxLength={80}
        />
        <div>
          <Input
            autoComplete="username"
            placeholder="Handle (e.g. kop_end)"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            required
            minLength={3}
            maxLength={30}
            pattern="[A-Za-z0-9_]+"
            title="Letters, numbers and underscore only"
          />
          <p className="mt-1 text-xs text-muted">Letters, numbers and underscore, 3–30 characters.</p>
        </div>
        <Input
          type="email"
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          autoComplete="new-password"
          placeholder="Password (min 8)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
        {error && (
          <p role="alert" className="text-sm text-attention">
            {error}
            {conflict && (
              <>
                {" "}
                <Link to="/login" className="underline">
                  Log in instead
                </Link>
              </>
            )}
          </p>
        )}
        <Button className="w-full" disabled={loading}>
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
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.forgotPassword(email.trim());
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed. Try again.");
    } finally {
      setLoading(false);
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
          {error && (
          <p role="alert" className="text-sm text-attention">
            {error}
          </p>
        )}
          <Button className="w-full" disabled={loading}>
            {loading ? "Sending…" : "Send reset link"}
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
            autoComplete="new-password"
            placeholder="New password (min 8)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
          {error && (
          <p role="alert" className="text-sm text-attention">
            {error}
          </p>
        )}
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
