/**
 * Generates shared + client personas and demo social content for all PL clubs.
 * Run: node scripts/gen-club-content.js
 */
const fs = require("fs");
const path = require("path");

const PL = [
  { slug: "arsenal", name: "Arsenal", short: "ARS", handle: "gunner_terrace", display: "James Hale", nick: "Clock End" },
  { slug: "aston-villa", name: "Aston Villa", short: "AVL", handle: "villa_end", display: "Priya Shah", nick: "Holte End" },
  { slug: "bournemouth", name: "Bournemouth", short: "BOU", handle: "cherries_row", display: "Dan Miller", nick: "Dean Court" },
  { slug: "brentford", name: "Brentford", short: "BRE", handle: "bees_block", display: "Owen Blake", nick: "Gtech" },
  { slug: "brighton", name: "Brighton", short: "BHA", handle: "seagulls_north", display: "Mia Chen", nick: "Amex" },
  { slug: "chelsea", name: "Chelsea", short: "CHE", handle: "bridge_blue", display: "Chris Doyle", nick: "Shed End" },
  { slug: "coventry-city", name: "Coventry City", short: "COV", handle: "sky_blue_row", display: "Ellie Grant", nick: "CBS Arena" },
  { slug: "crystal-palace", name: "Crystal Palace", short: "CRY", handle: "eagles_holmesdale", display: "Nate Brooks", nick: "Holmesdale" },
  { slug: "everton", name: "Everton", short: "EVE", handle: "toffee_park", display: "Liam Byrne", nick: "Goodison / Hill" },
  { slug: "fulham", name: "Fulham", short: "FUL", handle: "cottage_end", display: "Sophie Reed", nick: "Craven Cottage" },
  { slug: "hull-city", name: "Hull City", short: "HUL", handle: "tigers_north", display: "Ryan Cole", nick: "MKM" },
  { slug: "ipswich-town", name: "Ipswich Town", short: "IPS", handle: "tractor_boys", display: "Hannah Price", nick: "Portman Road" },
  { slug: "leeds-united", name: "Leeds United", short: "LEE", handle: "whites_kop", display: "Jack Thorne", nick: "Elland Road" },
  { slug: "liverpool", name: "Liverpool", short: "LIV", handle: "kop_end_voice", display: "Tom Kearns", nick: "Kop End" },
  { slug: "manchester-city", name: "Manchester City", short: "MCI", handle: "city_blue_moon", display: "Aisha Khan", nick: "Etihad" },
  { slug: "manchester-united", name: "Manchester United", short: "MUN", handle: "stretford_end", display: "Ben Walsh", nick: "Stretford End" },
  { slug: "newcastle-united", name: "Newcastle United", short: "NEW", handle: "toon_army_row", display: "Sarah Quinn", nick: "Gallowgate" },
  { slug: "nottingham-forest", name: "Nottingham Forest", short: "NFO", handle: "tricky_trees", display: "Marcus Hill", nick: "Trent End" },
  { slug: "sunderland", name: "Sunderland", short: "SUN", handle: "mackem_roar", display: "Jess Park", nick: "Roker / SoL" },
  { slug: "tottenham-hotspur", name: "Tottenham Hotspur", short: "TOT", handle: "lane_lane", display: "Alex Rivera", nick: "South Stand" },
];

const AVATARS = [
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&crop=face",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&crop=face",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&h=150&crop=face",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150&crop=face",
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&h=150&crop=face",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150&crop=face",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150&crop=face",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&crop=face",
];

const TWEETS = {
  arsenal: [
    "Title defence still on. Guimarães already looks like he belongs in that midfield.",
    "Konsa + Hincapié depth is exactly what we needed. Arteta’s window was serious.",
  ],
  "aston-villa": [
    "Losing Rogers hurts — £117m doesn’t fill the hole on a Tuesday night.",
    "Harwood-Bellis and Jackson give us a different shape. Need results fast.",
  ],
  bournemouth: [
    "Antonio Silva looks a proper CB upgrade. Quietly solid window.",
    "Di Gregorio on loan — keepers matter when you’re fighting weekly.",
  ],
  brentford: [
    "Diouf and Sangare arrival — Bees still building through the chaos.",
    "Losing Wissa last summer still stings. Need goals from somewhere.",
  ],
  brighton: [
    "Baleba gone for £70m. Reinvest properly or this season gets long.",
    "Vušković looks a steal. Hürzeler will trust youth again.",
  ],
  chelsea: [
    "Rogers for £117m is a statement. Alonso wants creators, not chaos.",
    "Enzo to City for £125m — window turned on its head. Squad rebuild continues.",
  ],
  "coventry-city": [
    "Back in the Premier League and still pinching ourselves. Every point is gold.",
    "Yirenkyi and Rushworth — promoted sides live on smart recruitment.",
  ],
  "crystal-palace": [
    "Timber and Chilwell late — Glasner still spinning plates.",
    "Wharton watch continues after the window. Keep him.",
  ],
  everton: [
    "Grealish back on loan — Goodison (and Hill) will love that.",
    "Ndiaye to City for £65m. Money helps, creativity left with him.",
  ],
  fulham: [
    "Larsson and Hugo depth — Silva always finds value in midfield.",
    "Quiet window, same identity. That’s Fulham.",
  ],
  "hull-city": [
    "Iroegbunam for £22m is huge for a promoted club. Ambition shown.",
    "Deadline day shopping spree — now make it stick on the pitch.",
  ],
  "ipswich-town": [
    "Palacios and Emersonn — Town not here to make up the numbers.",
    "Flemming late from Burnley. Need goals, not excuses.",
  ],
  "leeds-united": [
    "Trafford between the sticks — Elland Road will roar behind him.",
    "Bahoya and Bard loans. Fight for every scrap.",
  ],
  liverpool: [
    "Brughmans £30m — Slot keeps stacking the next wave.",
    "Window closed. Now the pitch has to answer the spend.",
  ],
  "manchester-city": [
    "Enzo for £125m AND Ndiaye AND Anderson. Pep’s successor era starts loud.",
    "Midfield rebuilt overnight. Standards don’t drop at City.",
  ],
  "manchester-united": [
    "Baleba, Santos, Tielemans — finally a midfield with legs and brains.",
    "Concentrated window. Now they have to play like a midfield.",
  ],
  "newcastle-united": [
    "Losing Guimarães and Tonali in one window is brutal.",
    "Fernández-Pardo £51m — Howe needs goals from new faces now.",
  ],
  "nottingham-forest": [
    "Delap and Diomandé — Forest shopping with intent again.",
    "Anderson to City for £116m. Bank it, replace the engine.",
  ],
  sunderland: [
    "Danso on loan, Fofana in — SoL nights will be noisy.",
    "Promoted and signing properly. Love to see it.",
  ],
  "tottenham-hotspur": [
    "Tonali for £100m. That is a Spurs midfield statement.",
    "Savinho and Marmoush from City — Frank’s attack just got electric.",
  ],
};

const NEWS = {
  arsenal: {
    title: "Guimarães completes £75m Emirates switch",
    excerpt: "Arsenal land Newcastle’s midfield engine as title-defence reinforcement.",
    body: "Bruno Guimarães has completed a £75m move to Arsenal from Newcastle United.\n\nThe Brazil international joins Ezri Konsa, Piero Hincapié and Christos Tzolis as part of a busy summer at the Emirates.\n\nArteta called it “a football decision first” — control, press resistance, and leadership in midfield.",
  },
  "aston-villa": {
    title: "Villa cash in on Rogers as rebuild continues",
    excerpt: "Morgan Rogers heads to Chelsea for a club-record £117m.",
    body: "Aston Villa have sold Morgan Rogers to Chelsea for £117m as the club reshapes its attack.\n\nArrivals including Nicolas Jackson and Taylor Harwood-Bellis signal a different profile under the new cycle.\n\nSupporters will judge the window on points, not press releases.",
  },
  bournemouth: {
    title: "Cherries add Silva to defensive core",
    excerpt: "Antonio Silva arrives from Benfica as Bournemouth strengthen at the back.",
    body: "Bournemouth have signed Antonio Silva from Benfica in a deal worth around £25.7m.\n\nThe centre-back is expected to compete immediately for a starting place.\n\nQuiet business, clear plan — typical Cherries.",
  },
  brentford: {
    title: "Bees land Diouf in £40m West Ham raid",
    excerpt: "El Hadji Malick Diouf joins Brentford as recruitment stays aggressive.",
    body: "Brentford have completed a £40m deal for West Ham’s El Hadji Malick Diouf.\n\nFurther arrivals including Mamadou Sangaré underline a window of transition after last summer’s exits.\n\nThe Gtech project continues to evolve.",
  },
  brighton: {
    title: "Baleba exit funds Brighton reset",
    excerpt: "Carlos Baleba joins Manchester United for £70m.",
    body: "Brighton have sold Carlos Baleba to Manchester United for £70m.\n\nThe Seagulls have already reinvested in defensive talent, including Luka Vušković from Tottenham.\n\nModel intact: develop, sell, reinvest.",
  },
  chelsea: {
    title: "Rogers arrives as Enzo joins City",
    excerpt: "Chelsea break the bank for Villa creator while selling Enzo Fernández for £125m.",
    body: "Chelsea have signed Morgan Rogers from Aston Villa for £117m — and sold Enzo Fernández to Manchester City for £125m on deadline day.\n\nXabi Alonso’s rebuild is moving at Premier League speed.\n\nThe Blues’ midfield and attack look unrecognisable from twelve months ago.",
  },
  "coventry-city": {
    title: "Sky Blues stock up for Premier League fight",
    excerpt: "Coventry add numbers and know-how after promotion.",
    body: "Coventry City have completed a busy summer designed for survival football.\n\nRecruitment focused on experience and athleticism rather than viral names.\n\nEvery point at CBS Arena will feel like a cup final.",
  },
  "crystal-palace": {
    title: "Palace close window with defensive depth",
    excerpt: "Late arrivals give Glasner options across the back line.",
    body: "Crystal Palace finalised late defensive additions before the deadline.\n\nQuinten Timber and Ben Chilwell among the names to land at Selhurst Park.\n\nStability first — then ambition.",
  },
  everton: {
    title: "Grealish returns as Ndiaye joins City",
    excerpt: "Everton welcome Jack Grealish on loan after selling Iliman Ndiaye for £65m.",
    body: "Everton have brought Jack Grealish back on loan from Manchester City — hours after confirming Iliman Ndiaye’s £65m departure to the Etihad.\n\nCreativity out, familiarity in.\n\nThe Toffees’ season will hinge on whether Grealish can spark a mid-table push.",
  },
  fulham: {
    title: "Silva’s Fulham keep shopping smart",
    excerpt: "Hugo Larsson among measured arrivals at Craven Cottage.",
    body: "Fulham’s summer stayed true to type: targeted, technical, no circus.\n\nHugo Larsson’s arrival adds midfield control.\n\nExpect the same footballing identity — with fresher legs.",
  },
  "hull-city": {
    title: "Tigers splash on Iroegbunam",
    excerpt: "£22m midfielder headline a bold promoted-club window.",
    body: "Hull City have signed Tim Iroegbunam from Everton for £22m as part of a deadline-day surge.\n\nPromoted clubs rarely spend like this without a plan.\n\nThe MKM Stadium expects fight and quality.",
  },
  "ipswich-town": {
    title: "Town add Palacios to midfield engine",
    excerpt: "Exequiel Palacios headlines Ipswich’s Premier League reinforcement.",
    body: "Ipswich Town have completed the signing of Exequiel Palacios as they build for another top-flight campaign.\n\nFurther attacking options arrived late in the window.\n\nPortman Road wants substance over nostalgia.",
  },
  "leeds-united": {
    title: "Trafford between the posts for Leeds",
    excerpt: "James Trafford joins as Elland Road prepares for another scrap.",
    body: "Leeds United have signed goalkeeper James Trafford.\n\nLoan arrivals Jean-Matteo Bahoya and Melvin Bard add attacking and wide depth.\n\nThe Whites’ window was about resilience.",
  },
  liverpool: {
    title: "Reds add Brughmans in £30m deal",
    excerpt: "Liverpool continue long-term stacking under Slot.",
    body: "Liverpool have signed Lucca Brughmans from Genk for £30m.\n\nAnother young profile for a squad still balancing experience and the next cycle.\n\nAnfield’s standard remains the same.",
  },
  "manchester-city": {
    title: "City smash midfield market — Enzo and Anderson",
    excerpt: "£125m Enzo Fernández and £116m Elliot Anderson headline an Etihad reset.",
    body: "Manchester City completed a historic midfield rebuild, signing Enzo Fernández for £125m and Elliot Anderson for £116m, plus Iliman Ndiaye for £65m.\n\nFew clubs rewrite a spine in one window.\n\nCity just did.",
  },
  "manchester-united": {
    title: "United midfield overhaul complete",
    excerpt: "Baleba, Santos and Tielemans arrive as Old Trafford bets on control.",
    body: "Manchester United have rebuilt their midfield with Carlos Baleba (£70m), Andrey Santos (£50m) and Youri Tielemans (£35m).\n\nConcentrated, expensive, necessary.\n\nThe pitch will decide if it was enough.",
  },
  "newcastle-united": {
    title: "Magpies reshaped after Guimarães and Tonali exits",
    excerpt: "Newcastle sell midfield stars and reinvest in attack.",
    body: "Newcastle United sold Bruno Guimarães to Arsenal (£75m) and Sandro Tonali to Tottenham (£100m).\n\nMatías Fernández-Pardo’s £51.4m arrival is part of the response.\n\nHowe’s side must rediscover rhythm quickly.",
  },
  "nottingham-forest": {
    title: "Forest cash Anderson windfall, add Delap",
    excerpt: "£116m Elliot Anderson sale funds another ambitious City Ground window.",
    body: "Nottingham Forest sold Elliot Anderson to Manchester City for £116m and reinvested in Liam Delap and Ousmane Diomandé.\n\nForest’s model is clear: sell high, buy hungry.\n\nThe City Ground expects another scrap near the top half.",
  },
  sunderland: {
    title: "Sunderland add Danso and Fofana",
    excerpt: "Promoted Black Cats keep spending with intent.",
    body: "Sunderland have added Kevin Danso on loan and Malick Fofana among a busy promoted-club window.\n\nThe Stadium of Light project is not here to survive quietly.\n\nNoise guaranteed.",
  },
  "tottenham-hotspur": {
    title: "Spurs land Tonali in £100m statement",
    excerpt: "Sandro Tonali headlines Tottenham’s biggest summer in years.",
    body: "Tottenham Hotspur have signed Sandro Tonali from Newcastle for £100m.\n\nFurther arrivals from Manchester City — Savinho and Omar Marmoush — reshape the attack.\n\nThis is a Spurs window with teeth.",
  },
};

const TOPICS = {
  arsenal: ["Does Guimarães start every big match?", "Title defence — what does good look like by Christmas?"],
  "aston-villa": ["Who replaces Rogers’ goals?", "Jackson as the main 9 — yes or no?"],
  bournemouth: ["Best XI after the window?", "Survive and push — realistic target?"],
  brentford: ["Where do the goals come from now?", "Diouf at wing-back or higher?"],
  brighton: ["Replacing Baleba’s press — who steps up?", "Vušković ready from day one?"],
  chelsea: ["Rogers vs the price tag — fair?", "Alonso’s first XI after Enzo exit?"],
  "coventry-city": ["First home win target — which fixture?", "Survival points tally?"],
  "crystal-palace": ["Keep Wharton at all costs?", "Best back three this season?"],
  everton: ["Grealish impact — starter or spark?", "Top-half realistic?"],
  fulham: ["Same system, new legs — enough?", "European push or mid-table?"],
  "hull-city": ["£22m midfielder expectations?", "How many points is success?"],
  "ipswich-town": ["Palacios as the tempo?", "Second season survival plan?"],
  "leeds-united": ["Trafford: long-term No.1?", "Promotion hangover or fight?"],
  liverpool: ["Young core vs experience — balance?", "Title challengers again?"],
  "manchester-city": ["Best midfield three after the spend?", "Standards after Guardiola era?"],
  "manchester-united": ["Baleba + Santos + Tielemans — first XI?", "Top four floor?"],
  "newcastle-united": ["Life after Guimarães — who runs midfield?", "Attacking fix after the sales?"],
  "nottingham-forest": ["Delap the main striker?", "Reinvest Anderson money well?"],
  sunderland: ["Premier League target — points?", "Danso partnership — who beside him?"],
  "tottenham-hotspur": ["Tonali as the midfield pivot?", "Spurs title talk — serious?"],
};

function esc(s) {
  return JSON.stringify(s);
}

function emailForFan(slug) {
  if (slug === "arsenal") return "fan@tribune.app";
  if (slug === "liverpool") return "kop@tribune.app";
  return `fan.${slug.replace(/-/g, ".")}@tribune.app`;
}

// --- shared personas ---
const personaEntries = [];
personaEntries.push(`  tribune_admin: {
    email: "admin@tribune.app",
    handle: "tribune_admin",
    displayName: "Tribune Admin",
    role: "admin" as const,
    teamSlug: null as string | null,
    following: 20,
    followers: 12000,
    bio: "Tribune desk admin — approvals, publishing, and league-wide moderation.",
    avatarUrl:
      "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&h=150&crop=face",
  }`);
personaEntries.push(`  terrace_desk: {
    email: "desk@tribune.app",
    handle: "terrace_desk",
    displayName: "Sam Okeke",
    role: "journalist" as const,
    teamSlug: null as string | null,
    following: 310,
    followers: 4920,
    bio: "Premier League desk — windows, wages, and what's actually moving across all 20 clubs.",
    avatarUrl:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a435?auto=format&fit=crop&w=150&h=150&crop=face",
  }`);

PL.forEach((t, i) => {
  personaEntries.push(`  ${t.handle}: {
    email: ${esc(emailForFan(t.slug))},
    handle: ${esc(t.handle)},
    displayName: ${esc(t.display)},
    role: "fan" as const,
    teamSlug: ${esc(t.slug)},
    following: ${80 + (i * 17) % 200},
    followers: ${120 + (i * 41) % 800},
    bio: ${esc(`${t.nick}. Matchday threads and honest post-mortems.`)},
    avatarUrl: ${esc(AVATARS[i % AVATARS.length])},
  }`);
});

const handles = ["tribune_admin", "terrace_desk", ...PL.map((t) => t.handle)];
const followingBlock = handles
  .map((h) => {
    const others = handles.filter((x) => x !== h).slice(0, 4);
    // admin + desk follow a sample of fans; fans follow admin + desk + 2 peers
    let list;
    if (h === "tribune_admin") {
      list = ["terrace_desk", ...PL.slice(0, 5).map((t) => t.handle)];
    } else if (h === "terrace_desk") {
      list = ["tribune_admin", ...PL.slice(0, 6).map((t) => t.handle)];
    } else {
      list = ["tribune_admin", "terrace_desk", ...others.filter((x) => x !== "tribune_admin" && x !== "terrace_desk").slice(0, 2)];
    }
    const entries = list
      .filter((x, i, a) => a.indexOf(x) === i && x !== h)
      .slice(0, 5)
      .map((x, idx) => `    { handle: ${esc(x)}${idx === 0 ? ", followsYou: true" : ""} }`)
      .join(",\n");
    return `  ${h}: [\n${entries},\n  ]`;
  })
  .join(",\n");

const sharedPersonas = `/** Shared terrace personas — stable handles for routes, auth, and seed data. */
export const PERSONAS = {
${personaEntries.join(",\n")}
} as const;

export type PersonaHandle = keyof typeof PERSONAS;

/** Who each persona follows — used in seed + profile Network tab. */
export const PROFILE_FOLLOWING: Record<
  PersonaHandle,
  Array<{ handle: PersonaHandle; followsYou?: boolean }>
> = {
${followingBlock}
};
`;

// --- client personas ---
const clientEntries = [];
clientEntries.push(`  tribune_admin: {
    id: "demo-admin",
    handle: "tribune_admin",
    displayName: "Tribune Admin",
    role: "admin" as const,
    teamSlug: null as string | null,
    teamShortName: "TRIB",
    following: 20,
    followers: 12000,
    bio: "Tribune desk admin — approvals, publishing, and league-wide moderation.",
    joinedLabel: "Joined 2026",
    avatarUrl:
      "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&h=150&crop=face",
    verified: true,
  }`);
clientEntries.push(`  terrace_desk: {
    id: "demo-desk",
    handle: "terrace_desk",
    displayName: "Sam Okeke",
    role: "journalist" as const,
    teamSlug: null as string | null,
    teamShortName: "TRIB",
    following: 310,
    followers: 4920,
    bio: "Premier League desk — windows, wages, and what's actually moving across all 20 clubs.",
    joinedLabel: "Joined Jun 2026",
    avatarUrl:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a435?auto=format&fit=crop&w=150&h=150&crop=face",
    verified: true,
  }`);
PL.forEach((t, i) => {
  clientEntries.push(`  ${t.handle}: {
    id: ${esc(`demo-fan-${t.slug}`)},
    handle: ${esc(t.handle)},
    displayName: ${esc(t.display)},
    role: "fan" as const,
    teamSlug: ${esc(t.slug)},
    teamShortName: ${esc(t.short)},
    following: ${80 + (i * 17) % 200},
    followers: ${120 + (i * 41) % 800},
    bio: ${esc(`${t.nick}. Matchday threads and honest post-mortems.`)},
    joinedLabel: "Joined Aug 2026",
    avatarUrl: ${esc(AVATARS[i % AVATARS.length])},
    verified: false,
  }`);
});

const clientPersonas = `/** Shared terrace personas — keep handles stable for routes & auth. */
export const PERSONAS = {
${clientEntries.join(",\n")}
} as const;

export type PersonaHandle = keyof typeof PERSONAS;
`;

// --- demo club content ---
const postBlocks = [];
let postIdx = 0;
PL.forEach((t, ti) => {
  const tweets = TWEETS[t.slug] || [`${t.name} through and through.`];
  tweets.forEach((body, bi) => {
    postIdx++;
    postBlocks.push(`  {
    id: ${esc(`demo-${t.slug}-${bi + 1}`)},
    kind: "text" as const,
    body: ${esc(body)},
    imageUrl: null,
    pollOptions: null,
    metadata: null,
    likeCount: ${20 + ((ti * 13 + bi * 7) % 400)},
    createdAtOffsetMin: ${30 + ti * 40 + bi * 15},
    authorHandle: ${esc(t.handle)},
    following: ${ti % 3 === 0},
  }`);
  });
});
// desk + admin league posts
postBlocks.push(`  {
    id: "demo-desk-window",
    kind: "text" as const,
    body: "Summer 2026 window recap: Enzo £125m, Rogers £117m, Anderson £116m, Tonali £100m. Record spend — now the table talks.",
    imageUrl: null,
    pollOptions: null,
    metadata: null,
    likeCount: 640,
    createdAtOffsetMin: 20,
    authorHandle: "terrace_desk",
    following: true,
  }`);
postBlocks.push(`  {
    id: "demo-admin-welcome",
    kind: "text" as const,
    body: "Tribune desk is live for 2026–27. Journalists apply in-app; fans keep it on the terrace. Play fair.",
    imageUrl: null,
    pollOptions: null,
    metadata: null,
    likeCount: 210,
    createdAtOffsetMin: 10,
    authorHandle: "tribune_admin",
    following: true,
  }`);

const newsBlocks = PL.map((t, i) => {
  const n = NEWS[t.slug];
  return `  {
    id: ${esc(`news-${t.slug}`)},
    title: ${esc(n.title)},
    slug: ${esc(`${t.slug}-summer-window-2026`)},
    excerpt: ${esc(n.excerpt)},
    body: ${esc(n.body)},
    coverUrl: null,
    publishedAtOffsetHrs: ${6 + i * 3},
    teamSlug: ${esc(t.slug)},
    authorHandle: "terrace_desk",
  }`;
});

const topicBlocks = [];
PL.forEach((t, i) => {
  const topics = TOPICS[t.slug] || [`${t.name} terrace — open thread`];
  topics.forEach((title, ti) => {
    topicBlocks.push(`  {
    id: ${esc(`tp-${t.slug}-${ti + 1}`)},
    title: ${esc(title)},
    body: ${esc(`Open terrace thread for ${t.name} supporters. Keep it sharp.`)},
    replyCount: ${ti === 0 && i < 5 ? 1 : 0},
    createdAtOffsetDays: ${1 + (i % 5)},
    authorHandle: ${esc(t.handle)},
    teamSlug: ${esc(t.slug)},
  }`);
  });
});

const demoContent = `/** Auto-generated club social content — run scripts/gen-club-content.js */
import type { FeedPost, NewsArticleDto, TerraceReplyDto, TerraceTopicDto } from "@tribune/shared";
import { PERSONAS, type PersonaHandle } from "@/data/personas";

const now = Date.now();

function author(handle: PersonaHandle, following = false): FeedPost["author"] {
  const p = PERSONAS[handle];
  return {
    id: p.id,
    handle: p.handle,
    displayName: p.displayName,
    avatarUrl: p.avatarUrl,
    role: p.role,
    teamSlug: p.teamSlug,
    teamShortName: p.teamShortName,
    following,
  };
}

type SeedPost = {
  id: string;
  kind: FeedPost["kind"];
  body: string;
  imageUrl: string | null;
  pollOptions: string[] | null;
  metadata: FeedPost["metadata"];
  likeCount: number;
  createdAtOffsetMin: number;
  authorHandle: PersonaHandle;
  following?: boolean;
};

const SEED_POSTS: SeedPost[] = [
${postBlocks.join(",\n")}
];

export function seedFeedPosts(): FeedPost[] {
  return SEED_POSTS.map((p) => ({
    id: p.id,
    kind: p.kind,
    body: p.body,
    imageUrl: p.imageUrl,
    pollOptions: p.pollOptions,
    metadata: p.metadata,
    likeCount: p.likeCount,
    createdAt: new Date(now - p.createdAtOffsetMin * 60_000).toISOString(),
    likedByMe: false,
    bookmarkedByMe: false,
    pollVoteIndex: null,
    author: author(p.authorHandle, p.following ?? false),
  }));
}

type SeedNews = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  coverUrl: string | null;
  publishedAtOffsetHrs: number;
  teamSlug: string;
  authorHandle: PersonaHandle;
};

const SEED_NEWS: SeedNews[] = [
${newsBlocks.join(",\n")}
];

export function seedClubNews(): NewsArticleDto[] {
  return SEED_NEWS.map((n) => {
    const a = PERSONAS[n.authorHandle];
    const team = Object.values(PERSONAS).find((p) => p.teamSlug === n.teamSlug);
    const short = team?.teamShortName ?? n.teamSlug.slice(0, 3).toUpperCase();
    const name =
      team && team.teamSlug
        ? Object.values(PERSONAS).find((p) => p.handle === team.handle)?.displayName
        : n.teamSlug;
    return {
      id: n.id,
      title: n.title,
      slug: n.slug,
      excerpt: n.excerpt,
      body: n.body,
      coverUrl: n.coverUrl,
      publishedAt: new Date(now - n.publishedAtOffsetHrs * 3_600_000).toISOString(),
      createdAt: new Date(now - n.publishedAtOffsetHrs * 3_600_000).toISOString(),
      team: {
        id: \`t-\${n.teamSlug}\`,
        slug: n.teamSlug,
        name: n.teamSlug
          .split("-")
          .map((w) => w[0]!.toUpperCase() + w.slice(1))
          .join(" "),
        shortName: short,
      },
      author: {
        id: a.id,
        handle: a.handle,
        displayName: a.displayName,
        avatarUrl: a.avatarUrl,
      },
    };
  });
}

type SeedTopic = {
  id: string;
  title: string;
  body: string;
  replyCount: number;
  createdAtOffsetDays: number;
  authorHandle: PersonaHandle;
  teamSlug: string;
};

const SEED_TOPICS: SeedTopic[] = [
${topicBlocks.join(",\n")}
];

export function seedClubTopics(): TerraceTopicDto[] {
  return SEED_TOPICS.map((t) => {
    const a = PERSONAS[t.authorHandle];
    return {
      id: t.id,
      title: t.title,
      body: t.body,
      replyCount: t.replyCount,
      createdAt: new Date(now - t.createdAtOffsetDays * 86_400_000).toISOString(),
      author: {
        id: a.id,
        handle: a.handle,
        displayName: a.displayName,
        avatarUrl: a.avatarUrl,
      },
      teamSlug: t.teamSlug,
    };
  });
}

export function seedClubReplies(): Record<string, TerraceReplyDto[]> {
  const desk = PERSONAS.terrace_desk;
  const first = SEED_TOPICS.find((t) => t.replyCount > 0);
  if (!first) return {};
  return {
    [first.id]: [
      {
        id: "rp-desk-1",
        body: "Good thread — keep it about the football.",
        createdAt: new Date(now - 3_600_000 * 8).toISOString(),
        author: {
          id: desk.id,
          handle: desk.handle,
          displayName: desk.displayName,
          avatarUrl: desk.avatarUrl,
        },
      },
    ],
  };
}

export const CLUB_FAN_HANDLES = ${esc(PL.map((t) => t.handle))} as const;
`;

fs.writeFileSync(path.join("shared/src/personas.ts"), sharedPersonas);
fs.writeFileSync(path.join("client/src/data/personas.ts"), clientPersonas);
fs.writeFileSync(path.join("client/src/data/demo-club-content.ts"), demoContent);
console.log("Wrote personas + demo-club-content");
console.log("fans", PL.length, "posts", postBlocks.length, "news", newsBlocks.length, "topics", topicBlocks.length);
