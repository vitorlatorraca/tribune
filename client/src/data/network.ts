import { PERSONAS, type PersonaHandle } from "@/data/personas";
import { PROFILE_FOLLOWING } from "@tribune/shared";

export type { PersonaHandle };

/** Following list for a profile handle (demo / offline). */
export function networkForHandle(handle: string): Array<{ handle: PersonaHandle; followsYou?: boolean }> {
  const key = handle as PersonaHandle;
  const list = (PROFILE_FOLLOWING as Record<string, Array<{ handle: string; followsYou?: boolean }>>)[key];
  if (!list) return [];
  return list
    .filter((e) => e.handle in PERSONAS)
    .map((e) => ({ handle: e.handle as PersonaHandle, followsYou: e.followsYou }));
}
