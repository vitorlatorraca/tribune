/** Re-export Opta / PL CDN helpers from shared (kept for existing imports). */
export {
  PLAYER_OPTA_CODES,
  normalizePlayerKey,
  playerPhotoUrl,
  plPlayerPhotoUrl,
  resolvePlayerOptaCode,
} from "@tribune/shared";

/** @deprecated Use resolvePlayerOptaCode — values are Opta codes, not API-Football IDs. */
export { resolvePlayerOptaCode as resolvePlayerApiId } from "@tribune/shared";
