import { PERSONAS } from "@/data/personas";
import type { SessionUser } from "@tribune/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";

function sessionFromPersona(
  email: string,
  persona: (typeof PERSONAS)[keyof typeof PERSONAS],
  overrides?: Partial<SessionUser>,
): SessionUser {
  return {
    id: persona.id,
    email,
    handle: persona.handle,
    displayName: persona.displayName,
    teamId: persona.teamSlug ? `demo-${persona.teamSlug}` : null,
    teamSlug: persona.teamSlug,
    role: persona.role,
    avatarUrl: persona.avatarUrl,
    ...overrides,
  };
}

/**
 * Seed accounts for offline demo when API/Postgres is down.
 * Local development only: production builds ship no demo passwords.
 */
const LOCAL_DEMO_PASSWORD = import.meta.env.DEV ? "password123" : null;

export const DEMO_ACCOUNTS: Array<{
  email: string;
  user: SessionUser;
}> = import.meta.env.DEV
  ? [
      {
        email: "fan@tribune.app",
        user: sessionFromPersona("fan@tribune.app", PERSONAS.gunner_terrace),
      },
      {
        email: "admin@tribune.app",
        user: sessionFromPersona("admin@tribune.app", PERSONAS.tribune_admin),
      },
      {
        email: "desk@tribune.app",
        user: sessionFromPersona("desk@tribune.app", PERSONAS.terrace_desk),
      },
      {
        email: "kop@tribune.app",
        user: sessionFromPersona("kop@tribune.app", PERSONAS.kop_end_voice),
      },
    ]
  : [];

export function matchDemoAccount(email: string, password: string) {
  if (!LOCAL_DEMO_PASSWORD || password !== LOCAL_DEMO_PASSWORD) return undefined;
  const normalized = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.email === normalized);
}

interface AuthState {
  user: SessionUser | null;
  demoMode: boolean;
  setUser: (user: SessionUser | null) => void;
  enterDemo: (teamSlug?: string) => void;
  enterDemoAccount: (email: string, password: string) => SessionUser | null;
  logoutLocal: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      demoMode: false,
      setUser: (user) => set({ user, demoMode: false }),
      enterDemo: (teamSlug = "arsenal") => {
        const persona =
          Object.values(PERSONAS).find((p) => p.role === "fan" && p.teamSlug === teamSlug) ??
          PERSONAS.gunner_terrace;
        set({
          user: sessionFromPersona(`fan.${teamSlug}@tribune.app`, persona, {
            teamSlug,
            teamId: `demo-${teamSlug}`,
          }),
          demoMode: true,
        });
      },
      enterDemoAccount: (email, password) => {
        const match = matchDemoAccount(email, password);
        if (!match) return null;
        set({ user: match.user, demoMode: true });
        return match.user;
      },
      logoutLocal: () => set({ user: null, demoMode: false }),
    }),
    { name: "tribune-auth", version: 4 },
  ),
);
