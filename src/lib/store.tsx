"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { buildSeedState, defaultSettings, STATE_VERSION } from "./seed";
import type { AppState, Matter, Note, ReferenceLists, User, UserSettings } from "./types";
import { uid } from "./format";

const STORAGE_KEY = "legal-matters-app:v1";

interface Store {
  ready: boolean;
  state: AppState;
  currentUser: User;
  settings: UserSettings;
  switchUser: (id: string) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  toggleWatch: (matterId: string) => void;
  saveMatter: (m: Matter) => void;
  deleteMatter: (id: string) => void;
  addNote: (matterId: string, text: string) => void;
  toggleKeyDate: (matterId: string, keyDateId: string) => void;
  saveUser: (u: User) => void;
  updateLists: (lists: ReferenceLists) => void;
  updateFx: (fx: AppState["fxToUsd"]) => void;
  resetDemo: () => void;
  importState: (s: AppState) => void;
}

const Ctx = createContext<Store | null>(null);

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === STATE_VERSION) return parsed;
    }
  } catch {
    // ignore corrupt storage – fall back to seed
  }
  return buildSeedState();
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => buildSeedState());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setState(load());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, ready]);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const settings = state.settings[currentUser.id] ?? defaultSettings(currentUser.role);

  // Apply personal look & feel to <html>.
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = settings.theme === "dark" || (settings.theme === "system" && mq.matches);
      root.classList.toggle("dark", dark);
    };
    apply();
    root.dataset.accent = settings.accent;
    root.dataset.density = settings.density;
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme, settings.accent, settings.density]);

  const log = useCallback(
    (s: AppState, action: string): AppState => ({
      ...s,
      audit: [{ id: uid("a"), at: new Date().toISOString(), userId: s.currentUserId, action }, ...s.audit].slice(0, 500),
    }),
    [],
  );

  const store = useMemo<Store>(
    () => ({
      ready,
      state,
      currentUser,
      settings,
      switchUser: (id) => setState((s) => ({ ...s, currentUserId: id })),
      updateSettings: (patch) =>
        setState((s) => ({
          ...s,
          settings: { ...s.settings, [s.currentUserId]: { ...(s.settings[s.currentUserId] ?? settings), ...patch } },
        })),
      toggleWatch: (matterId) =>
        setState((s) => {
          const cur = s.settings[s.currentUserId] ?? settings;
          const watchlist = cur.watchlist.includes(matterId)
            ? cur.watchlist.filter((x) => x !== matterId)
            : [...cur.watchlist, matterId];
          return { ...s, settings: { ...s.settings, [s.currentUserId]: { ...cur, watchlist } } };
        }),
      saveMatter: (m) =>
        setState((s) => {
          const exists = s.matters.some((x) => x.id === m.id);
          const updated = { ...m, updatedAt: new Date().toISOString() };
          const matters = exists ? s.matters.map((x) => (x.id === m.id ? updated : x)) : [updated, ...s.matters];
          return log({ ...s, matters }, `${exists ? "Updated" : "Created"} matter ${m.reference}`);
        }),
      deleteMatter: (id) =>
        setState((s) => {
          const m = s.matters.find((x) => x.id === id);
          return log({ ...s, matters: s.matters.filter((x) => x.id !== id) }, `Deleted matter ${m?.reference ?? id}`);
        }),
      addNote: (matterId, text) =>
        setState((s) => {
          const note: Note = { id: uid("n"), authorId: s.currentUserId, createdAt: new Date().toISOString(), text };
          return {
            ...s,
            matters: s.matters.map((m) =>
              m.id === matterId ? { ...m, notes: [note, ...m.notes], updatedAt: note.createdAt } : m,
            ),
          };
        }),
      toggleKeyDate: (matterId, keyDateId) =>
        setState((s) => ({
          ...s,
          matters: s.matters.map((m) =>
            m.id === matterId
              ? { ...m, keyDates: m.keyDates.map((k) => (k.id === keyDateId ? { ...k, done: !k.done } : k)) }
              : m,
          ),
        })),
      saveUser: (u) =>
        setState((s) => {
          const exists = s.users.some((x) => x.id === u.id);
          const users = exists ? s.users.map((x) => (x.id === u.id ? u : x)) : [...s.users, u];
          const st = s.settings[u.id] ? s.settings : { ...s.settings, [u.id]: defaultSettings(u.role) };
          return log({ ...s, users, settings: st }, `${exists ? "Updated" : "Added"} user ${u.name}`);
        }),
      updateLists: (lists) => setState((s) => log({ ...s, lists }, "Updated reference lists")),
      updateFx: (fx) => setState((s) => log({ ...s, fxToUsd: fx }, "Updated FX rates")),
      resetDemo: () => setState(() => buildSeedState()),
      importState: (imported) => setState(() => log(imported, "Imported workspace data")),
    }),
    [ready, state, currentUser, settings, log],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

export function canEdit(user: User) {
  return user.role === "admin" || user.role === "counsel";
}

export function isAdmin(user: User) {
  return user.role === "admin";
}
