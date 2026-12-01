import type {
  AppState,
  Currency,
  KeyDate,
  Matter,
  MatterStage,
  MatterStatus,
  Note,
  Party,
  Priority,
  ReferenceLists,
  User,
  UserSettings,
} from "./types";

export const STATE_VERSION = 1;

export const seedUsers: User[] = [
  { id: "u1", name: "Anna Holm", email: "anna.holm@example.com", title: "General Counsel", role: "admin", initials: "AH", active: true },
  { id: "u2", name: "Mads Kristensen", email: "mads.kristensen@example.com", title: "Senior Legal Counsel", role: "counsel", initials: "MK", active: true },
  { id: "u3", name: "Sofie Lund", email: "sofie.lund@example.com", title: "Legal Counsel – Claims", role: "counsel", initials: "SL", active: true },
  { id: "u4", name: "James Whitfield", email: "james.whitfield@example.com", title: "Legal Counsel – Chartering", role: "counsel", initials: "JW", active: true },
  { id: "u5", name: "Peter Nygaard", email: "peter.nygaard@example.com", title: "Head of Commercial", role: "commercial", initials: "PN", active: true },
  { id: "u6", name: "Lena Berg", email: "lena.berg@example.com", title: "Finance Controller", role: "viewer", initials: "LB", active: true },
];

export const seedLists: ReferenceLists = {
  matterTypes: [
    "Cargo claim",
    "Charterparty dispute",
    "Demurrage / Laytime",
    "Off-hire",
    "Bill of lading dispute",
    "Collision",
    "General average",
    "Salvage",
    "Bunker quality",
    "Unsafe port / berth",
    "Shipbuilding / Sale & purchase",
    "Personal injury / Crew",
    "Sanctions / Regulatory",
  ],
  forums: [
    "LMAA Arbitration (London)",
    "SMA Arbitration (New York)",
    "SCMA Arbitration (Singapore)",
    "HKMAG Arbitration (Hong Kong)",
    "English High Court (Admiralty)",
    "Danish Maritime & Commercial Court",
    "Nordic Offshore & Maritime Arbitration",
    "Negotiation (pre-proceedings)",
    "Mediation",
  ],
  businessUnits: ["Tankers", "Dry Bulk", "Container Liner", "Gas Carriers", "Projects & MPP"],
};

export const fxToUsd: Record<Currency, number> = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  DKK: 0.145,
  SGD: 0.74,
  NOK: 0.093,
};

export function defaultSettings(role: User["role"]): UserSettings {
  return {
    theme: "system",
    accent: "navy",
    density: "comfortable",
    defaultMatterScope: role === "counsel" ? "mine" : "all",
    reportingCurrency: "USD",
    dateFormat: "d mmm yyyy",
    deadlineHorizonDays: 30,
    widgets: {
      kpis: true,
      deadlines: true,
      timeBars: true,
      stageBreakdown: true,
      recentActivity: true,
      watchlist: true,
    },
    watchlist: [],
  };
}

// Deterministic PRNG so demo data is identical across reloads/deploys.
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const vessels = [
  ["NORDIC AURORA", "9734521"], ["MAERSK HALDEN", "9812247"], ["STAR ESBJERG", "9456312"],
  ["OCEAN TRIUMPH", "9623874"], ["BALTIC PIONEER", "9387110"], ["CAPE FREDERIKSHAVN", "9701238"],
  ["SEA ODIN", "9554871"], ["ATLANTIC GRACE", "9672043"], ["PACIFIC LYNX", "9845519"],
  ["GAS SKAGEN", "9790034"], ["NORTHERN JADE", "9418892"], ["MV KATTEGAT", "9512067"],
  ["SVENDBORG SPIRIT", "9688415"], ["BOW HELSINGØR", "9567321"], ["TORM VALIANT", "9601284"],
];

const counterparties = [
  "Cargill Ocean Transportation", "Trafigura Maritime Logistics", "Vitol SA", "COSCO Shipping Bulk",
  "Oldendorff Carriers", "Glencore Agriculture", "Shell International Trading & Shipping",
  "Louis Dreyfus Company", "Pacific Basin Shipping", "Hapag-Lloyd AG", "Bunge SA",
  "Yangzijiang Shipbuilding", "Petrobras", "Navios Maritime", "ADM International",
];

const externalCounsel = [
  "Hill Dickinson LLP", "HFW", "Reed Smith LLP", "Stephenson Harwood", "Watson Farley & Williams",
  "Clyde & Co", "Gorrissen Federspiel", "Kromann Reumert", "Ince & Co", "Holman Fenwick Willan Singapore",
  "Freehill Hogan & Mahar (NY)", "In-house only",
];

const titleTemplates: Record<string, string[]> = {
  "Cargo claim": ["Cargo damage – wet damage to soybean cargo", "Cargo shortage – discharge at Qingdao", "Contamination of CPP cargo", "Reefer cargo temperature deviation"],
  "Charterparty dispute": ["Speed & consumption claim under NYPE", "Wrongful early redelivery", "Hire withheld – performance dispute", "Trading limits breach"],
  "Demurrage / Laytime": ["Demurrage claim – congestion at Santos", "Laytime dispute – NOR validity", "Despatch / demurrage reconciliation"],
  "Off-hire": ["Off-hire – main engine breakdown", "Off-hire – detention by port state control"],
  "Bill of lading dispute": ["Misdelivery without production of B/L", "Clausing dispute – mate's receipt"],
  Collision: ["Collision in Singapore Strait", "Allision with berth – Rotterdam"],
  "General average": ["GA declared after engine room fire", "GA – grounding off Gabon"],
  Salvage: ["Salvage claim – LOF 2020", "Towage & salvage – disabled vessel"],
  "Bunker quality": ["Off-spec VLSFO – engine damage", "Bunker quantity dispute – Fujairah"],
  "Unsafe port / berth": ["Unsafe berth – hull damage on departure"],
  "Shipbuilding / Sale & purchase": ["Newbuilding delay – liquidated damages", "MOA dispute – deficiency on delivery"],
  "Personal injury / Crew": ["Crew injury – mooring line incident"],
  "Sanctions / Regulatory": ["Sanctions screening – refusal of voyage orders", "EU ETS surcharge allocation dispute"],
};

const forumByType = (type: string, r: () => number): string => {
  if (type === "Collision") return r() > 0.5 ? "English High Court (Admiralty)" : "LMAA Arbitration (London)";
  if (type === "General average" || type === "Salvage") return r() > 0.5 ? "LMAA Arbitration (London)" : "Negotiation (pre-proceedings)";
  if (type === "Personal injury / Crew") return "Danish Maritime & Commercial Court";
  const pool = [
    "LMAA Arbitration (London)", "LMAA Arbitration (London)", "LMAA Arbitration (London)",
    "SMA Arbitration (New York)", "SCMA Arbitration (Singapore)", "HKMAG Arbitration (Hong Kong)",
    "Danish Maritime & Commercial Court", "Nordic Offshore & Maritime Arbitration",
    "Negotiation (pre-proceedings)", "Mediation",
  ];
  return pool[Math.floor(r() * pool.length)];
};

const stages: MatterStage[] = [
  "pre_action", "notice", "tribunal_constituted", "pleadings", "disclosure", "witness_evidence", "hearing", "award",
];

function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}
function addDays(base: Date, days: number) {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export function buildSeedMatters(today = new Date()): Matter[] {
  const r = mulberry32(42);
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const counsel = ["u1", "u2", "u2", "u3", "u3", "u3", "u4", "u4"];
  const bus = seedLists.businessUnits;
  const types = Object.keys(titleTemplates);
  const currencies: Currency[] = ["USD", "USD", "USD", "USD", "EUR", "GBP", "DKK", "SGD"];
  const matters: Matter[] = [];
  const N = 42;

  for (let i = 0; i < N; i++) {
    const type = i < types.length ? types[i] : pick(types);
    const [vessel, imo] = pick(vessels);
    const currency = pick(currencies);
    const fx = fxToUsd[currency];
    const sizeUsd = Math.round((50_000 + Math.pow(r(), 2.2) * 6_500_000) / 1000) * 1000;
    const claimAmount = Math.round(sizeUsd / fx / 1000) * 1000;
    const party: Party = r() > 0.45 ? "claimant" : "respondent";
    const counterclaimAmount = r() > 0.75 ? Math.round((claimAmount * (0.1 + r() * 0.6)) / 1000) * 1000 : 0;
    const openedOffset = -Math.floor(20 + r() * 900);
    const opened = addDays(today, openedOffset);
    const incident = addDays(opened, -Math.floor(15 + r() * 200));

    const roll = r();
    let status: MatterStatus = "open";
    if (roll > 0.9) status = "on_hold";
    else if (roll > 0.76) status = "settled";
    else if (roll > 0.66) status = "closed";
    if (openedOffset > -120 && status !== "open") status = "open";

    const forum = forumByType(type, r);
    const arbitral = !forum.startsWith("Negotiation") && !forum.startsWith("Mediation");
    let stage: MatterStage = arbitral
      ? stages[Math.min(stages.length - 1, Math.floor(r() * stages.length))]
      : r() > 0.5 ? "pre_action" : "notice";
    if (status === "settled") stage = "settlement";
    if (status === "closed") stage = arbitral ? (r() > 0.4 ? "award" : "enforcement") : "settlement";

    const closed = status === "settled" || status === "closed"
      ? addDays(opened, Math.floor(90 + r() * Math.max(1, -openedOffset - 90)))
      : undefined;
    const closedDate = closed && closed < today ? closed : status === "open" || status === "on_hold" ? undefined : addDays(today, -Math.floor(5 + r() * 60));

    const budget = Math.round((40_000 + sizeUsd * (0.05 + r() * 0.12)) / 5000) * 5000;
    const spendRatio = status === "open" || status === "on_hold" ? 0.1 + r() * 0.95 : 0.5 + r() * 0.7;
    const legalSpend = Math.round((budget * spendRatio) / 500) * 500;
    const reserve = party === "respondent" && status !== "closed" && status !== "settled"
      ? Math.round((claimAmount * fx * (0.2 + r() * 0.6)) / 5000) * 5000
      : 0;
    const settlementAmount = status === "settled" ? Math.round((claimAmount * (0.3 + r() * 0.5)) / 1000) * 1000 : undefined;

    const ownerId = pick(counsel);
    const team = Array.from(new Set([ownerId, pick(counsel), ...(r() > 0.7 ? ["u5"] : [])]));

    const keyDates: KeyDate[] = [];
    const live = status === "open" || status === "on_hold";
    const dateLabels: Record<MatterStage, string[]> = {
      pre_action: ["Response to letter of claim", "Without prejudice meeting"],
      notice: ["Appoint arbitrator (14-day notice)", "Respond to notice of arbitration"],
      tribunal_constituted: ["Claim submissions due", "Agree procedural timetable"],
      pleadings: ["Defence & Counterclaim due", "Reply & Defence to Counterclaim due"],
      disclosure: ["Disclosure deadline", "Requests for further information"],
      witness_evidence: ["Exchange of witness statements", "Expert reports due"],
      hearing: ["Pre-hearing review", "Final hearing"],
      award: ["Award expected", "Deadline for appeal (s.69)"],
      appeal: ["Appeal hearing"],
      enforcement: ["Enforcement application"],
      settlement: ["Settlement payment due"],
    };
    if (live) {
      const labels = dateLabels[stage];
      labels.forEach((label, k) => {
        keyDates.push({
          id: `kd${i}-${k}`,
          label,
          date: iso(addDays(today, Math.floor(-10 + r() * 95) + k * 21)),
          done: false,
        });
      });
      keyDates.push({ id: `kd${i}-p`, label: "Matter opened", date: iso(opened), done: true });
    }
    let timeBar: string | undefined;
    if (live && (stage === "pre_action" || stage === "notice")) {
      timeBar = iso(addDays(today, Math.floor(5 + r() * 160)));
    }

    const notes: Note[] = [
      {
        id: `n${i}-0`,
        authorId: ownerId,
        createdAt: addDays(opened, 1).toISOString(),
        text: `Matter opened. Initial review of ${type.toLowerCase()} documentation completed; P&I club notified.`,
      },
    ];
    if (live) {
      notes.push({
        id: `n${i}-1`,
        authorId: pick(counsel),
        createdAt: addDays(today, -Math.floor(r() * 25)).toISOString(),
        text: pick([
          "Received counsel's preliminary view on merits – reasonable prospects (60–65%).",
          "Without prejudice offer received from counterparty; under review with commercial team.",
          "Tribunal issued procedural order no. 2. Timetable updated.",
          "Expert instructed on vessel performance data.",
          "Chased owners' P&I club for security; LOU expected next week.",
          "Updated reserve following call with external counsel.",
        ]),
      });
    }

    const title = pick(titleTemplates[type]);
    const year = opened.getUTCFullYear();
    matters.push({
      id: `m${i + 1}`,
      reference: `LM-${year}-${String(100 + i).padStart(4, "0")}`,
      title: `${title} – ${vessel}`,
      type,
      forum,
      status,
      stage,
      party,
      priority: pick<Priority>(["low", "medium", "medium", "high", "high", "critical"]),
      businessUnit: pick(bus),
      vessel,
      imo,
      counterparty: pick(counterparties),
      externalCounsel: pick(externalCounsel),
      contract: pick([
        "Time charterparty on amended NYPE 2015 form",
        "Voyage charterparty on Asbatankvoy form",
        "Voyage charterparty on Gencon 1994 form",
        "Bills of lading incorporating charterparty terms",
        "Shelltime 4 time charterparty",
        "BIMCO Supplytime 2017",
        "BIMCO Bunker Terms 2018",
        "SAJ Shipbuilding contract",
        "Norwegian Saleform 2012",
      ]),
      claimAmount,
      counterclaimAmount,
      currency,
      reserve,
      legalSpend,
      budget,
      settlementAmount,
      ownerId,
      teamIds: team,
      incidentDate: iso(incident),
      openedDate: iso(opened),
      closedDate: closedDate ? iso(closedDate) : undefined,
      timeBar,
      keyDates,
      notes,
      description:
        `${party === "claimant" ? "We are claimant" : "We are respondent"} in a ${type.toLowerCase()} matter concerning ${vessel} (IMO ${imo}). ` +
        `The dispute arises under the governing contract and is being handled ${arbitral ? `in ${forum}` : "commercially at this stage"}.`,
      updatedAt: addDays(today, -Math.floor(r() * 30)).toISOString(),
    });
  }
  return matters;
}

export function buildSeedState(): AppState {
  const settings: Record<string, UserSettings> = {};
  for (const u of seedUsers) settings[u.id] = defaultSettings(u.role);
  settings.u3.watchlist = ["m3", "m7"];
  settings.u2.watchlist = ["m1"];
  return {
    version: STATE_VERSION,
    currentUserId: "u3",
    users: seedUsers,
    matters: buildSeedMatters(),
    lists: seedLists,
    settings,
    fxToUsd,
    audit: [
      { id: "a0", at: new Date().toISOString(), userId: "u1", action: "Demo workspace initialised" },
    ],
  };
}
