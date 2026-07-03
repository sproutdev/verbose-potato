// Versioned save/load. Every save on disk/localStorage is `{ v, data }`.
// Never read `data` directly from storage — always go through `migrate()`.

export const CURRENT_VERSION = 1 as const;

export type Company = {
  id: string;
  name: string;
  size: "corporate" | "startup";
  status: "applied" | "interview" | "offer" | "closed" | "ghosted";
  via: "cold" | "referral" | "network";
  excitement: 1 | 2 | 3;
  remote: boolean;
  role?: string;
  link?: string;
  notes?: string;
  dates: { applied: string; updated: string };
};

export type LifeEvent = {
  id: string;
  kind: "meal" | "rest" | "trip";
  note?: string;
  date: string;
};

export type Entry = {
  id: string;
  date: string;
  oneLine: string;
};

export type Settings = {
  soundMuted: boolean;
  musicVolume: number;
  effectsVolume: number;
  calmMode: boolean;
  reducedMotion: boolean;
  chunkUnlockRate: number;
};

export type SaveDataV1 = {
  companies: Company[];
  lifeEvents: LifeEvent[];
  reflections: Entry[];
  meta: {
    streakLamps: number;
    lastOpened: string;
    settings: Settings;
  };
};

export type Save = {
  v: typeof CURRENT_VERSION;
  data: SaveDataV1;
};

const STORAGE_KEY = "kokoro-city-save";

function defaultSettings(): Settings {
  return {
    soundMuted: false,
    musicVolume: 0.6,
    effectsVolume: 0.8,
    calmMode: false,
    reducedMotion: false,
    chunkUnlockRate: 3,
  };
}

function freshSave(): Save {
  return {
    v: CURRENT_VERSION,
    data: {
      companies: [],
      lifeEvents: [],
      reflections: [],
      meta: {
        streakLamps: 0,
        lastOpened: new Date().toISOString(),
        settings: defaultSettings(),
      },
    },
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Runs on every load. Chains version-to-version upgrades so no save is ever
// read without passing through here first. Unrecognized/corrupt input falls
// back to a fresh save rather than throwing — absence has zero penalty, but
// so does a broken parse.
export function migrate(raw: unknown): Save {
  if (!isPlainObject(raw) || typeof raw.v !== "number") {
    return freshSave();
  }

  let candidate: { v: number; data: unknown } = {
    v: raw.v,
    data: raw.data,
  };

  // Future migrations chain here as the version climbs, e.g.:
  // if (candidate.v === 1) { candidate = migrateV1toV2(candidate); }

  if (candidate.v !== CURRENT_VERSION || !isPlainObject(candidate.data)) {
    return freshSave();
  }

  return { v: CURRENT_VERSION, data: candidate.data as SaveDataV1 };
}

export function load(): Save {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return freshSave();

  try {
    return migrate(JSON.parse(raw));
  } catch {
    return freshSave();
  }
}

export function save(current: Save): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
}
