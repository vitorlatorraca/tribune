import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import { type ReactNode, useEffect, useState } from "react";

const SESSION_CHECK_MS = 2500;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("session check timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export function AuthBootstrap({ children }: { children: ReactNode }) {
  const demoMode = useAuthStore((s) => s.demoMode);
  const setUser = useAuthStore((s) => s.setUser);
  const logoutLocal = useAuthStore((s) => s.logoutLocal);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      if (demoMode) {
        if (!cancelled) setReady(true);
        return;
      }
      try {
        const { user } = await withTimeout(api.me(), SESSION_CHECK_MS);
        if (!cancelled) setUser(user);
      } catch {
        // API down or no session — show login / keep local demo state cleared
        if (!cancelled) logoutLocal();
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, [demoMode, setUser, logoutLocal]);

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper text-sm text-muted">
        Loading Tribune…
      </div>
    );
  }

  return children;
}
