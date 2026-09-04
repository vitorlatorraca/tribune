/**
 * Premier League Opta photo codes → official headshots.
 * CDN: resources.premierleague.com/premierleague/photos/players/250x250/p{code}.png
 *
 * Note: stored on players as `apiFootballId` for historical schema reasons —
 * values are Opta codes, not API-Football IDs.
 */

export function plPlayerPhotoUrl(optaCode: number): string {
  return `https://resources.premierleague.com/premierleague/photos/players/250x250/p${optaCode}.png`;
}

/** Opta codes keyed by normalised (NFD, lowercased) player / short name. */
export const PLAYER_OPTA_CODES: Record<string, number> = {
  "david raya": 154561,
  raya: 154561,
  "ben white": 198869,
  white: 198869,
  "william saliba": 462424,
  saliba: 462424,
  // CB #6 — short "Gabriel" on pitch maps here (not Martinelli)
  "gabriel magalhaes": 226597,
  gabriel: 226597,
  "jurrien timber": 445122,
  timber: 445122,
  "declan rice": 204480,
  rice: 204480,
  "martin odegaard": 184029,
  odegaard: 184029,
  "eberechi eze": 232413,
  eze: 232413,
  "bukayo saka": 223340,
  saka: 223340,
  "kai havertz": 219847,
  havertz: 219847,
  "noni madueke": 248857,
  madueke: 248857,
  "gabriel martinelli": 444145,
  martinelli: 444145,
  "joao pedro": 475168,
  "viktor gyokeres": 224117,
  gyokeres: 224117,
  "martin zubimendi": 481655,
  zubimendi: 481655,
  "cristhian mosquera": 500040,
  mosquera: 500040,
  "piero hincapie": 448104,
  hincapie: 448104,
  "kepa arrizabalaga": 109745,
  kepa: 109745,
  "alexander isak": 219168,
  isak: 219168,
  "florian wirtz": 494595,
  wirtz: 494595,
  "hugo ekitike": 510663,
  ekitike: 510663,
  "milos kerkez": 544877,
  kerkez: 544877,
  "jeremie frimpong": 216094,
  frimpong: 216094,
  "marc guehi": 209036,
  guehi: 209036,
  "gianluigi donnarumma": 204936,
  donnarumma: 204936,
  "benjamin sesko": 485711,
  sesko: 485711,
  "bryan mbeumo": 446008,
  mbeumo: 446008,
  "matheus cunha": 430871,
  cunha: 430871,
  "liam delap": 463034,
  delap: 463034,
  "jamie gittens": 463936,
  gittens: 463936,
  "alejandro garnacho": 493105,
  garnacho: 493105,
  "emanuel emegha": 503037,
  emegha: 503037,
  "adam wharton": 496221,
  wharton: 496221,
  "ethan nwaneri": 499175,
  nwaneri: 499175,
  "tijjani reijnders": 433036,
  reijnders: 433036,
  "rayan ait-nouri": 448514,
  "ait-nouri": 448514,
  "reiss nelson": 200641,
  nelson: 200641,
  "yoane wissa": 216646,
  wissa: 216646,
  "nick woltemade": 470313,
  woltemade: 470313,
  "anthony elanga": 449434,
  elanga: 449434,
  "jacob ramsey": 232653,
  ramsey: 232653,
  "malick thiaw": 465642,
  thiaw: 465642,
  "mohammed kudus": 460842,
  kudus: 460842,
  "xavi simons": 493362,
  simons: 493362,
  "mathys tel": 511499,
  tel: 511499,
  "jorrel hato": 551210,
  hato: 551210,
  "facundo buonanotte": 536916,
  buonanotte: 536916,
  "nicolas jackson": 517052,
  jackson: 517052,
  "rayan cherki": 466052,
  cherki: 466052,
  "james trafford": 432720,
  trafford: 432720,
  "senne lammens": 465247,
  lammens: 465247,
  "marcus rashford": 176297,
  rashford: 176297,
  "evann guessand": 485337,
  guessand: 485337,
  "harvey elliott": 444884,
  elliott: 444884,
  "simon adingra": 535818,
  adingra: 535818,
  "brian brobbey": 441264,
  brobbey: 441264,
  "christian norgaard": 128295,
  norgaard: 128295,
};

export function normalizePlayerKey(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function resolvePlayerOptaCode(name: string): number | undefined {
  const key = normalizePlayerKey(name);
  if (PLAYER_OPTA_CODES[key]) return PLAYER_OPTA_CODES[key];
  const parts = key.split(/\s+/);
  if (parts.length >= 2) {
    const last = parts[parts.length - 1]!;
    // Avoid last-token collisions for shared first names (e.g. Gabriel)
    if (last !== "gabriel" && PLAYER_OPTA_CODES[last]) return PLAYER_OPTA_CODES[last];
    const firstLast = `${parts[0]} ${last}`;
    if (PLAYER_OPTA_CODES[firstLast]) return PLAYER_OPTA_CODES[firstLast];
  }
  return undefined;
}

export function playerPhotoUrl(nameOrCode: string | number): string | null {
  if (typeof nameOrCode === "number") return plPlayerPhotoUrl(nameOrCode);
  const code = resolvePlayerOptaCode(nameOrCode);
  if (!code) return null;
  return plPlayerPhotoUrl(code);
}
