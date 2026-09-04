import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import { type ReactNode, useEffect, useState } from "react";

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
        const { user } = await api.me();
        if (!cancelled) setUser(user);
      } catch {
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
